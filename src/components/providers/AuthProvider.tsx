"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import Script from "next/script";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import {
  getFirebaseClient,
  isFirebaseConfigured,
  signInWithGoogleOneTapToken,
  signInWithGooglePopup,
  signOutUser,
} from "@/lib/firebase/client";
import { getUserProfile, syncSiteOrigin, upsertUserProfile } from "@/lib/firebase/db";
import type { UserProfile } from "@/types";

const notifiedSessionLoginUids = new Set<string>();
const lastLoginNotifyAt = new Map<string, number>();
const inFlightProfileSyncs = new Map<string, Promise<UserProfile>>();

function notifyLoginEvent(params: {
  uid: string;
  email: string;
  displayName: string;
  isNewUser: boolean;
}) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  const prevAt = lastLoginNotifyAt.get(params.uid) || 0;
  if (now - prevAt < 10000) return;

  const sessionKey = `ske_fcm_login_${params.uid}`;
  if (notifiedSessionLoginUids.has(params.uid)) return;
  try {
    if (window.sessionStorage.getItem(sessionKey)) {
      notifiedSessionLoginUids.add(params.uid);
      return;
    }
  } catch {
    // ignore storage restrictions
  }

  lastLoginNotifyAt.set(params.uid, now);
  notifiedSessionLoginUids.add(params.uid);
  try {
    window.sessionStorage.setItem(sessionKey, "1");
  } catch {
    // ignore storage restrictions
  }

  fetch("/api/notifications/user-registered", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      uid: params.uid,
      email: params.email,
      displayName: params.displayName,
      isNewUser: params.isNewUser,
      siteUrl: window.location.origin,
    }),
  }).catch(() => {});
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfile: (updates: Partial<UserProfile>) => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: () => void;
          cancel: () => void;
        };
      };
    };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [gsiReady, setGsiReady] = useState<boolean>(false);

  const syncFirebaseUser = useCallback(
    async (fbUser: FirebaseUser | null) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        if (typeof window !== "undefined") {
          syncSiteOrigin(window.location.origin).catch(() => {});
        }

        const existing = await getUserProfile(fbUser.uid);
        if (existing) {
          setUser(existing);
          notifyLoginEvent({
            uid: existing.uid,
            email: existing.email || fbUser.email || "",
            displayName: existing.displayName || fbUser.displayName || "Guest Member",
            isNewUser: false,
          });
        } else {
          let syncPromise = inFlightProfileSyncs.get(fbUser.uid);
          const isFirstSync = !syncPromise;
          if (!syncPromise) {
            syncPromise = upsertUserProfile(fbUser.uid, {
              uid: fbUser.uid,
              email: fbUser.email || "",
              displayName: fbUser.displayName || "Guest Member",
              photoURL: fbUser.photoURL || "",
              profileCompleted: false,
              isAdmin: false,
            });
            inFlightProfileSyncs.set(fbUser.uid, syncPromise);
          }

          const created = await syncPromise;
          inFlightProfileSyncs.delete(fbUser.uid);
          setUser(created);

          if (isFirstSync) {
            notifyLoginEvent({
              uid: created.uid,
              email: created.email,
              displayName: created.displayName,
              isNewUser: true,
            });
          }
        }
      } catch (err) {
        console.error("Failed to sync account:", err);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const { auth } = getFirebaseClient();
    if (!auth) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      syncFirebaseUser(fbUser);
    });
    return () => unsub();
  }, [syncFirebaseUser]);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!gsiReady || !isFirebaseConfigured || !clientId || loading || user) {
      return;
    }
    if (!window.google?.accounts?.id) return;

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) return;
          try {
            const cred = await signInWithGoogleOneTapToken(response.credential);
            await syncFirebaseUser(cred.user);
          } catch (err) {
            console.error("Google One Tap sign-in failed:", err);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.prompt();
    } catch {
      // ignore prompt suppression
    }
  }, [gsiReady, loading, user, syncFirebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithGooglePopup();
    await syncFirebaseUser(cred.user);
  }, [syncFirebaseUser]);

  const signOut = useCallback(async () => {
    if (user && typeof window !== "undefined") {
      notifiedSessionLoginUids.delete(user.uid);
      lastLoginNotifyAt.delete(user.uid);
      try {
        window.sessionStorage.removeItem(`ske_fcm_login_${user.uid}`);
      } catch {
        // ignore
      }
    }
    await signOutUser();
    window.google?.accounts?.id?.cancel();
    setUser(null);
  }, [user]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const latest = await getUserProfile(user.uid);
    if (latest) setUser(latest);
  }, [user]);

  const saveProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user) throw new Error("Please sign in to save your profile.");
      const updated = await upsertUserProfile(user.uid, updates);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      signInWithGoogle,
      signOut,
      refreshProfile,
      saveProfile,
    }),
    [user, loading, signInWithGoogle, signOut, refreshProfile, saveProfile]
  );

  return (
    <AuthContext.Provider value={value}>
      {isFirebaseConfigured && process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGsiReady(true)}
        />
      ) : null}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

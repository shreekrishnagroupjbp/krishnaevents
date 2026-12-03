"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Loader2,
  MapPin,
  MessageCircleHeart,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { SuggestedEventCard } from "@/lib/ai-concierge";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggestedEvents?: SuggestedEventCard[];
}

const STARTER_PROMPTS = [
  "Upcoming events batao",
  "Dress code & seats kitni bachi?",
  "Booking aur pass kaise milega?",
  "Organizer contact & WhatsApp",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Namaste! Main **Krishna AI** hoon — aapka event concierge.\nMujhse upcoming kitty parties, picnics, ticket prices, venues, ya booking & pass ke baare mein kuch bhi poochhein!",
};

let messageSeq = 0;
function nextMessageId(prefix: string): string {
  messageSeq += 1;
  return `${prefix}-${messageSeq}`;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|`[^`]+`)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#1C1917]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`c-${keyIdx++}`}
          className="rounded bg-[#F8EFEA] px-1.5 py-0.5 text-[11px] font-semibold text-[#7A1C4B]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isInternal = href.startsWith("/");
        const isSafeExternal =
          href.startsWith("https://") ||
          href.startsWith("http://") ||
          href.startsWith("tel:");

        if (isInternal) {
          parts.push(
            <Link
              key={`l-${keyIdx++}`}
              href={href}
              className="font-semibold text-[#7A1C4B] underline decoration-[#C89B3C]/70 underline-offset-2 hover:text-[#5E1439]"
            >
              {label}
            </Link>
          );
        } else if (isSafeExternal) {
          parts.push(
            <a
              key={`a-${keyIdx++}`}
              href={href}
              target={href.startsWith("tel:") ? undefined : "_blank"}
              rel={href.startsWith("tel:") ? undefined : "noreferrer"}
              className="font-semibold text-[#2E6F40] underline decoration-[#2E6F40]/50 underline-offset-2 hover:opacity-80"
            >
              {label}
            </a>
          );
        } else {
          parts.push(label);
        }
      } else {
        parts.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function FormattedMessageContent({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={`sp-${idx}`} className="h-1" />;

        const bulletMatch = /^[-*•]\s+(.*)$/.exec(line);
        if (bulletMatch) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-0.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C89B3C]" />
              <span>{renderInlineFormatting(bulletMatch[1])}</span>
            </div>
          );
        }

        const numMatch = /^(\d+)\.\s+(.*)$/.exec(line);
        if (numMatch) {
          return (
            <div key={`num-${idx}`} className="flex items-start gap-2 pl-0.5">
              <span className="font-semibold text-[#7A1C4B]">{numMatch[1]}.</span>
              <span>{renderInlineFormatting(numMatch[2])}</span>
            </div>
          );
        }

        return <p key={`p-${idx}`}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function EventAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending, open]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: nextMessageId("u"),
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        suggestedEvents?: SuggestedEventCard[];
      };

      const replyText =
        data.reply ||
        data.error ||
        "Maaf kijiye, abhi jawab nahi mil paya. Aap +91 94796 27275 par call kar sakte hain.";

      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("a"),
          role: "assistant",
          content: replyText,
          suggestedEvents: Array.isArray(data.suggestedEvents)
            ? data.suggestedEvents
            : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("err"),
          role: "assistant",
          content:
            "Network issue ke kaaran abhi connect nahi ho pa raha. Kripya dobara try karein ya **+91 94796 27275** par sampark karein.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setInput("");
  };

  return (
    <div className="fixed bottom-4 right-4 z-[45] flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Krishna Events AI Assistant"
          className="mb-3 flex h-[min(540px,calc(100vh-6.5rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-[#EADCD4] bg-[#FFFDF9] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#7A1C4B] to-[#5E1439] px-4 py-3.5 text-[#FFFDF9]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-[#F5D68E]/40 bg-[#FFFDF9]/15">
                <Sparkles className="h-4 w-4 text-[#F5D68E]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display truncate text-base font-bold leading-tight">
                  Krishna AI Concierge
                </h2>
                <p className="truncate text-[11px] text-[#F8EFEA]/85">
                  Events, Pricing, Venues &amp; Booking Help
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="rounded-full p-1.5 text-[#F8EFEA]/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="rounded-full p-1.5 text-[#F8EFEA]/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-[#FFFDF9] px-4 py-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      isUser
                        ? "rounded-br-sm bg-[#7A1C4B] text-[#FFFDF9]"
                        : "rounded-bl-sm border border-[#EADCD4] bg-[#F8EFEA]/75 text-[#1C1917]"
                    }`}
                  >
                    {isUser ? (
                      <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    ) : (
                      <FormattedMessageContent content={msg.content} />
                    )}
                  </div>

                  {!isUser &&
                    msg.suggestedEvents &&
                    msg.suggestedEvents.length > 0 && (
                      <div className="mt-2 w-full max-w-[92%] space-y-1.5">
                        {msg.suggestedEvents.map((evt) => (
                          <Link
                            key={evt.id}
                            href={evt.href}
                            className="group flex items-center justify-between gap-2 rounded-2xl border border-[#EADCD4] bg-white px-3 py-2 text-left shadow-xs transition hover:border-[#7A1C4B]/50 hover:bg-[#F8EFEA]/40"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-full bg-[#7A1C4B]/10 px-2 py-0.5 text-[10px] font-bold text-[#7A1C4B]">
                                  {evt.category}
                                </span>
                                <span className="text-[11px] font-bold text-[#2E6F40]">
                                  {evt.priceLabel}
                                </span>
                              </div>
                              <p className="font-display mt-0.5 truncate text-xs font-bold text-[#1C1917] group-hover:text-[#7A1C4B]">
                                {evt.title}
                              </p>
                              <p className="mt-0.5 flex items-center gap-2 truncate text-[10px] text-[#57534E]">
                                <span className="inline-flex items-center gap-1">
                                  <CalendarDays className="h-3 w-3 text-[#7A1C4B]" />
                                  {evt.dateLabel}
                                </span>
                                <span className="inline-flex items-center gap-1 truncate">
                                  <MapPin className="h-3 w-3 text-[#2E6F40]" />
                                  {evt.venue}
                                </span>
                              </p>
                            </div>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#7A1C4B] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </Link>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="w-56 space-y-2 rounded-2xl rounded-bl-sm border border-[#EADCD4] bg-[#F8EFEA]/85 px-3.5 py-2.5 text-xs text-[#57534E]">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7A1C4B]" />
                    <span className="font-medium">Soch raha hoon...</span>
                  </div>
                  <div className="shimmer-box h-2.5 w-full rounded-full" />
                  <div className="shimmer-box h-2.5 w-3/4 rounded-full" />
                </div>
              </div>
            )}

            {messages.length === 1 && !sending && (
              <div className="pt-1">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  Quick Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-full border border-[#EADCD4] bg-[#F8EFEA] px-3 py-1.5 text-xs font-medium text-[#7A1C4B] transition hover:border-[#7A1C4B] hover:bg-[#7A1C4B] hover:text-white cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#EADCD4] bg-[#F8EFEA]/60 px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Events, price, venue ya pass poochhein..."
              maxLength={500}
              className="flex-1 rounded-full border border-[#EADCD4] bg-white px-3.5 py-2 text-xs text-[#1C1917] placeholder:text-[#57534E]/70 focus:border-[#7A1C4B] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7A1C4B] text-white shadow-sm transition hover:bg-[#5E1439] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close Krishna AI assistant" : "Open Krishna AI assistant"}
        className="group inline-flex items-center gap-2.5 rounded-full border border-[#C89B3C]/60 bg-[#7A1C4B] px-4 py-3 text-sm font-semibold text-[#FFFDF9] shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5E1439] cursor-pointer"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[#FFFDF9]/15">
          {open ? (
            <X className="h-4 w-4 text-[#F5D68E]" />
          ) : (
            <MessageCircleHeart className="h-4 w-4 text-[#F5D68E]" />
          )}
        </span>
        <span className="hidden sm:inline">
          {open ? "Close Assistant" : "Ask Krishna AI"}
        </span>
        <span className="sm:hidden">{open ? "Close" : "AI Help"}</span>
      </button>
    </div>
  );
}

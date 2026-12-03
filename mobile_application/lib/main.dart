import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:url_launcher/url_launcher.dart';

const String kDriveFileScope = 'https://www.googleapis.com/auth/drive.file';

final GoogleSignIn kGoogleSignIn = GoogleSignIn(
  scopes: const <String>['email', kDriveFileScope],
);

class AppPalette {
  static const Color warmIvory = Color(0xFFFFFDF9);
  static const Color champagneBlush = Color(0xFFF8EFEA);
  static const Color royalPlum = Color(0xFF7A1C4B);
  static const Color royalPlumDark = Color(0xFF5E1439);
  static const Color botanicalGreen = Color(0xFF2E6F40);
  static const Color warmCharcoal = Color(0xFF1C1917);
  static const Color mutedStone = Color(0xFF57534E);
  static const Color softSand = Color(0xFFEADCD4);
  static const Color goldAccent = Color(0xFFC89B3C);
}

const List<String> kEventCategories = [
  'Kitty Party',
  'Picnic',
  'Festive Celebration',
  'Brunch & Games',
  'Family Gathering',
];

@pragma('vm:entry-point')
Future<void> _firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  try {
    await Firebase.initializeApp();
  } catch (_) {}
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  bool appConnected = true;
  try {
    await Firebase.initializeApp();
    FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);
  } catch (_) {
    appConnected = false;
  }
  runApp(KrishnaEventsAdminApp(appConnected: appConnected));
}

class KrishnaEventsAdminApp extends StatelessWidget {
  const KrishnaEventsAdminApp({super.key, required this.appConnected});

  final bool appConnected;

  @override
  Widget build(BuildContext context) {
    final baseTextTheme = GoogleFonts.plusJakartaSansTextTheme();
    return MaterialApp(
      title: 'Krishna Events Host',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: AppPalette.warmIvory,
        colorScheme: ColorScheme.fromSeed(
          seedColor: AppPalette.royalPlum,
          primary: AppPalette.royalPlum,
          secondary: AppPalette.botanicalGreen,
          surface: AppPalette.warmIvory,
          onSurface: AppPalette.warmCharcoal,
        ),
        textTheme: baseTextTheme.copyWith(
          displayLarge: GoogleFonts.fraunces(fontWeight: FontWeight.w700),
          headlineMedium: GoogleFonts.fraunces(fontWeight: FontWeight.w700),
          titleLarge: GoogleFonts.fraunces(fontWeight: FontWeight.w700),
        ),
        appBarTheme: AppBarTheme(
          backgroundColor: AppPalette.warmIvory,
          foregroundColor: AppPalette.warmCharcoal,
          elevation: 0,
          scrolledUnderElevation: 0.5,
          titleTextStyle: GoogleFonts.fraunces(
            fontSize: 19,
            fontWeight: FontWeight.w700,
            color: AppPalette.warmCharcoal,
          ),
        ),
        cardTheme: CardTheme(
          color: AppPalette.champagneBlush,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: const BorderSide(color: AppPalette.softSand),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: AppPalette.softSand),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: AppPalette.softSand),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: AppPalette.royalPlum, width: 1.5),
          ),
        ),
      ),
      home: appConnected ? const HostAccessGate() : const AppSetupNoticeScreen(),
    );
  }
}

// ============================================================================
// 1. FRIENDLY SETUP & ACCESS SCREENS (NO TECHNICAL JARGON)
// ============================================================================

class AppSetupNoticeScreen extends StatelessWidget {
  const AppSetupNoticeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: AppPalette.champagneBlush,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: AppPalette.softSand),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const CircleAvatar(
                      radius: 30,
                      backgroundColor: AppPalette.royalPlum,
                      child: Icon(Icons.celebration_rounded, color: Colors.white, size: 30),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'App Setup Needed',
                      style: GoogleFonts.fraunces(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: AppPalette.warmCharcoal,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 10),
                    const Text(
                      'This host app is almost ready. Please finish adding your account connection file to the app package and reopen it.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 14, color: AppPalette.mutedStone, height: 1.5),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class HostAccessGate extends StatelessWidget {
  const HostAccessGate({super.key});

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, authSnap) {
        if (authSnap.connectionState == ConnectionState.waiting) {
          return const _LoadingScaffold(message: 'Opening Krishna Events...');
        }
        final user = authSnap.data;
        if (user == null) {
          return const HostSignInScreen();
        }

        return StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
          stream: FirebaseFirestore.instance.collection('users').doc(user.uid).snapshots(),
          builder: (context, userDocSnap) {
            if (userDocSnap.connectionState == ConnectionState.waiting) {
              return const _LoadingScaffold(message: 'Checking host access...');
            }

            final data = userDocSnap.data?.data();
            if (userDocSnap.hasData && !userDocSnap.data!.exists) {
              FirebaseFirestore.instance.collection('users').doc(user.uid).set({
                'uid': user.uid,
                'email': user.email ?? '',
                'displayName': user.displayName ?? 'Member',
                'photoURL': user.photoURL ?? '',
                'phone': '',
                'city': '',
                'profileCompleted': false,
                'isAdmin': false,
                'role': 'member',
                'createdAt': DateTime.now().toIso8601String(),
                'updatedAt': DateTime.now().toIso8601String(),
              }, SetOptions(merge: true));
              return HostAccessPendingScreen(user: user);
            }

            final bool isAdmin = data?['isAdmin'] == true;
            if (!isAdmin) {
              return HostAccessPendingScreen(user: user);
            }

            return HostDashboardShell(hostUser: user);
          },
        );
      },
    );
  }
}

class _LoadingScaffold extends StatelessWidget {
  const _LoadingScaffold({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(color: AppPalette.royalPlum),
              const SizedBox(height: 16),
              Text(
                message,
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppPalette.mutedStone),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class HostSignInScreen extends StatefulWidget {
  const HostSignInScreen({super.key});

  @override
  State<HostSignInScreen> createState() => _HostSignInScreenState();
}

class _HostSignInScreenState extends State<HostSignInScreen> {
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _busy = false;
  bool _showEmailLogin = false;
  String? _error;

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _signInWithGoogle() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final GoogleSignInAccount? googleUser = await kGoogleSignIn.signIn();
      if (googleUser == null) {
        if (mounted) setState(() => _busy = false);
        return;
      }
      final GoogleSignInAuthentication googleAuth = await googleUser.authentication;
      final OAuthCredential credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );
      await FirebaseAuth.instance.signInWithCredential(credential);
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'Could not sign in right now. Please try again.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _signInWithEmail() async {
    if (_emailCtrl.text.trim().isEmpty || _passwordCtrl.text.isEmpty) {
      setState(() => _error = 'Please enter both your email and password.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await FirebaseAuth.instance.signInWithEmailAndPassword(
        email: _emailCtrl.text.trim(),
        password: _passwordCtrl.text,
      );
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'Email or password did not match. Please check and retry.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: AppPalette.champagneBlush,
                  borderRadius: BorderRadius.circular(28),
                  border: Border.all(color: AppPalette.softSand),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Center(
                      child: Container(
                        height: 64,
                        width: 64,
                        decoration: BoxDecoration(
                          color: AppPalette.royalPlum,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: const Icon(
                          Icons.qr_code_scanner_rounded,
                          color: Colors.white,
                          size: 34,
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Text(
                      'Krishna Events Host',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.fraunces(
                        fontSize: 26,
                        fontWeight: FontWeight.bold,
                        color: AppPalette.warmCharcoal,
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Manage events, approve passes, scan tickets at the gate, and share celebration photos & videos.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 13, color: AppPalette.mutedStone, height: 1.45),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.red.shade50,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.red.shade200),
                        ),
                        child: Text(
                          _error!,
                          style: TextStyle(fontSize: 12, color: Colors.red.shade800),
                        ),
                      ),
                    ],
                    const SizedBox(height: 22),
                    FilledButton.icon(
                      onPressed: _busy ? null : _signInWithGoogle,
                      style: FilledButton.styleFrom(
                        backgroundColor: AppPalette.royalPlum,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      icon: _busy
                          ? const SizedBox(
                              height: 18,
                              width: 18,
                              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.login_rounded),
                      label: const Text(
                        'Continue with Google',
                        style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextButton(
                      onPressed: () => setState(() => _showEmailLogin = !_showEmailLogin),
                      child: Text(
                        _showEmailLogin
                            ? 'Hide Email Sign-In'
                            : 'Sign in with Email & Password',
                        style: const TextStyle(color: AppPalette.royalPlum, fontSize: 12),
                      ),
                    ),
                    if (_showEmailLogin) ...[
                      const SizedBox(height: 8),
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(labelText: 'Email Address'),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _passwordCtrl,
                        obscureText: true,
                        decoration: const InputDecoration(labelText: 'Password'),
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton(
                        onPressed: _busy ? null : _signInWithEmail,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppPalette.royalPlum,
                          side: const BorderSide(color: AppPalette.royalPlum),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(30),
                          ),
                        ),
                        child: const Text(
                          'Sign In',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class HostAccessPendingScreen extends StatelessWidget {
  const HostAccessPendingScreen({super.key, required this.user});
  final User user;

  Future<void> _signOut() async {
    await kGoogleSignIn.signOut();
    await FirebaseAuth.instance.signOut();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: AppPalette.champagneBlush,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: AppPalette.softSand),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const CircleAvatar(
                      radius: 32,
                      backgroundColor: AppPalette.royalPlum,
                      child: Icon(Icons.lock_outline_rounded, color: Colors.white, size: 30),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Host Access Required',
                      style: GoogleFonts.fraunces(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: AppPalette.warmCharcoal,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'You are signed in as ${user.email ?? user.displayName ?? 'Member'}, which does not have organizer access yet.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 13, color: AppPalette.mutedStone, height: 1.5),
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'Please ask the main organizer to enable Admin access for your account. Once enabled, this screen will unlock automatically.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: AppPalette.mutedStone, height: 1.45),
                    ),
                    const SizedBox(height: 20),
                    FilledButton.icon(
                      onPressed: _signOut,
                      style: FilledButton.styleFrom(
                        backgroundColor: AppPalette.royalPlum,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                      icon: const Icon(Icons.logout_rounded, size: 18),
                      label: const Text('Switch Account'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ============================================================================
// 2. MAIN HOST SHELL (5 RESPONSIVE TABS)
// ============================================================================

class HostDashboardShell extends StatefulWidget {
  const HostDashboardShell({super.key, required this.hostUser});
  final User hostUser;

  @override
  State<HostDashboardShell> createState() => _HostDashboardShellState();
}

class _HostDashboardShellState extends State<HostDashboardShell> {
  int _tabIndex = 0;
  String? _selectedEventId;
  String _siteUrl = '';
  String _defaultUpiId = '';
  String _defaultUpiName = 'Krishna Events';
  String _supportPhone = '+91 94796 27275';
  bool _overrideEventUpi = true;
  StreamSubscription<String>? _tokenRefreshSub;
  StreamSubscription<RemoteMessage>? _fcmForegroundSub;
  StreamSubscription<RemoteMessage>? _fcmOpenedSub;

  @override
  void initState() {
    super.initState();
    // Warm up Google Drive sign-in session silently when host opens app.
    kGoogleSignIn.signInSilently();
    _loadSiteUrl();
    _loadGlobalSettings();
    _setupAdminFcm();
  }

  @override
  void dispose() {
    _tokenRefreshSub?.cancel();
    _fcmForegroundSub?.cancel();
    _fcmOpenedSub?.cancel();
    super.dispose();
  }

  Future<void> _loadSiteUrl() async {
    try {
      final snap = await FirebaseFirestore.instance
          .collection('app_config')
          .doc('site')
          .get();
      final url = _normalizeSiteUrl((snap.data()?['siteUrl'] ?? '').toString());
      if (url.isNotEmpty && mounted) {
        setState(() => _siteUrl = url);
      }
    } catch (_) {}
  }

  Future<void> _loadGlobalSettings() async {
    try {
      final snap = await FirebaseFirestore.instance
          .collection('app_config')
          .doc('settings')
          .get();
      final data = snap.data();
      if (data != null && mounted) {
        setState(() {
          _defaultUpiId = (data['defaultUpiId'] ?? '').toString().trim();
          final name = (data['defaultUpiName'] ?? '').toString().trim();
          if (name.isNotEmpty) _defaultUpiName = name;
          final phone = (data['supportPhone'] ?? '').toString().trim();
          if (phone.isNotEmpty) _supportPhone = phone;
          _overrideEventUpi = data['overrideEventUpi'] != false;
        });
      }
    } catch (_) {}
  }

  Future<void> _saveFcmToken(String? token) async {
    if (token == null || token.trim().isEmpty) return;
    try {
      await FirebaseFirestore.instance
          .collection('users')
          .doc(widget.hostUser.uid)
          .set({
        'fcmTokens': FieldValue.arrayUnion([token.trim()]),
        'updatedAt': DateTime.now().toIso8601String(),
      }, SetOptions(merge: true));
    } catch (_) {}
  }

  Future<void> _setupAdminFcm() async {
    try {
      final messaging = FirebaseMessaging.instance;
      await messaging.requestPermission(alert: true, badge: true, sound: true);
      await messaging.subscribeToTopic('admin_alerts');
      final token = await messaging.getToken();
      await _saveFcmToken(token);

      _tokenRefreshSub = messaging.onTokenRefresh.listen(_saveFcmToken);

      _fcmForegroundSub = FirebaseMessaging.onMessage.listen((msg) {
        if (!mounted) return;
        final title = msg.notification?.title ?? 'Krishna Events Alert';
        final body = msg.notification?.body ?? '';
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppPalette.royalPlum,
            duration: const Duration(seconds: 5),
            content: Text(
              body.isNotEmpty ? '$title\n$body' : title,
              style: const TextStyle(color: Colors.white),
            ),
            action: msg.data['type'] == 'event_registration'
                ? SnackBarAction(
                    label: 'View',
                    textColor: AppPalette.champagneBlush,
                    onPressed: () {
                      if (mounted) setState(() => _tabIndex = 2);
                    },
                  )
                : null,
          ),
        );
      });

      _fcmOpenedSub = FirebaseMessaging.onMessageOpenedApp.listen((msg) {
        if (msg.data['type'] == 'event_registration' && mounted) {
          setState(() => _tabIndex = 2);
        }
      });

      final initialMsg = await messaging.getInitialMessage();
      if (initialMsg?.data['type'] == 'event_registration' && mounted) {
        setState(() => _tabIndex = 2);
      }
    } catch (_) {}
  }

  Future<void> _openHostSettings() async {
    final siteCtrl = TextEditingController(text: _siteUrl);
    final upiCtrl = TextEditingController(text: _defaultUpiId);
    final upiNameCtrl = TextEditingController(text: _defaultUpiName);
    final phoneCtrl = TextEditingController(text: _supportPhone);
    bool overrideUpi = _overrideEventUpi;
    String? fcmDiagMsg;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: AppPalette.warmIvory,
          title: Text(
            'App Settings & Host',
            style: GoogleFonts.fraunces(fontWeight: FontWeight.bold),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Signed in: ${widget.hostUser.email ?? widget.hostUser.displayName ?? 'Organizer'}\nKrishna Events • Kajal Vishwakarma • Jabalpur',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: AppPalette.botanicalGreen,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  kGoogleSignIn.currentUser != null
                      ? 'Google Drive connected: ${kGoogleSignIn.currentUser!.email}'
                      : 'Google Drive connects automatically on upload.',
                  style: const TextStyle(fontSize: 11, color: AppPalette.mutedStone),
                ),
                const SizedBox(height: 14),
                const Text(
                  'Global Payment & Contact',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: AppPalette.royalPlum,
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: upiCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Global UPI ID',
                    hintText: 'yourname@oksbi',
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: upiNameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'UPI Display Name',
                    hintText: 'Krishna Events',
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(
                    labelText: 'Support / WhatsApp Phone',
                  ),
                ),
                SwitchListTile(
                  value: overrideUpi,
                  activeColor: AppPalette.botanicalGreen,
                  contentPadding: EdgeInsets.zero,
                  title: const Text(
                    'Apply Global UPI to all events',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                  onChanged: (v) => setDialogState(() => overrideUpi = v),
                ),
                const Divider(height: 18),
                TextField(
                  controller: siteCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Website URL (Emails & Push)',
                    hintText: 'https://your-website.com',
                  ),
                ),
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: () async {
                    final clean = _normalizeSiteUrl(siteCtrl.text);
                    if (clean.isEmpty) {
                      setDialogState(() => fcmDiagMsg = 'Enter a valid Website URL above first.');
                      return;
                    }
                    final token = await FirebaseMessaging.instance.getToken().catchError((_) => null);
                    await _saveFcmToken(token);
                    final result = await _postSiteJsonApi(
                      user: widget.hostUser,
                      preferredSiteUrl: clean,
                      path: '/api/notifications/test-fcm',
                      timeout: const Duration(seconds: 15),
                    );
                    setDialogState(() {
                      fcmDiagMsg = result.ok
                          ? 'Test push sent! (${result.data['sentCount'] ?? 1} device)'
                          : result.errorMessage;
                    });
                  },
                  icon: const Icon(Icons.notifications_active_outlined, size: 18),
                  label: const Text('Test Push Notification'),
                ),
                if (fcmDiagMsg != null) ...[
                  const SizedBox(height: 6),
                  Text(
                    fcmDiagMsg!,
                    style: const TextStyle(fontSize: 11, color: AppPalette.mutedStone),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () async {
                Navigator.of(ctx).pop();
                try {
                  final token = await FirebaseMessaging.instance.getToken();
                  if (token != null) {
                    await FirebaseFirestore.instance
                        .collection('users')
                        .doc(widget.hostUser.uid)
                        .update({
                      'fcmTokens': FieldValue.arrayRemove([token]),
                    });
                  }
                  await FirebaseMessaging.instance.unsubscribeFromTopic('admin_alerts');
                } catch (_) {}
                await kGoogleSignIn.signOut();
                await FirebaseAuth.instance.signOut();
              },
              child: const Text('Sign Out', style: TextStyle(color: Colors.red)),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: AppPalette.royalPlum),
              onPressed: () async {
                final cleanSite = _normalizeSiteUrl(siteCtrl.text);
                final cleanUpi = upiCtrl.text.trim();
                final cleanUpiName = upiNameCtrl.text.trim().isNotEmpty
                    ? upiNameCtrl.text.trim()
                    : 'Krishna Events';
                final cleanPhone = phoneCtrl.text.trim().isNotEmpty
                    ? phoneCtrl.text.trim()
                    : '+91 94796 27275';

                setState(() {
                  _siteUrl = cleanSite;
                  _defaultUpiId = cleanUpi;
                  _defaultUpiName = cleanUpiName;
                  _supportPhone = cleanPhone;
                  _overrideEventUpi = overrideUpi;
                });

                try {
                  await FirebaseFirestore.instance
                      .collection('app_config')
                      .doc('settings')
                      .set({
                    'defaultUpiId': cleanUpi,
                    'defaultUpiName': cleanUpiName,
                    'supportPhone': cleanPhone,
                    'overrideEventUpi': overrideUpi,
                    'updatedAt': DateTime.now().toIso8601String(),
                  }, SetOptions(merge: true));

                  if (cleanSite.isNotEmpty) {
                    await FirebaseFirestore.instance
                        .collection('app_config')
                        .doc('site')
                        .set({
                      'siteUrl': cleanSite,
                      'updatedAt': DateTime.now().toIso8601String(),
                    }, SetOptions(merge: true));
                  }
                } catch (_) {}
                if (ctx.mounted) {
                  Navigator.of(ctx).pop();
                }
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      backgroundColor: AppPalette.botanicalGreen,
                      content: Text('Global settings updated!'),
                    ),
                  );
                }
              },
              child: const Text('Save Settings'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      GateScannerTab(
        hostUser: widget.hostUser,
        selectedEventId: _selectedEventId,
        onEventChanged: (id) => setState(() => _selectedEventId = id),
        siteUrl: _siteUrl,
      ),
      AttendanceTrackerTab(
        hostUser: widget.hostUser,
        selectedEventId: _selectedEventId,
        onEventChanged: (id) => setState(() => _selectedEventId = id),
        siteUrl: _siteUrl,
      ),
      ApprovalsTab(
        hostUser: widget.hostUser,
        selectedEventId: _selectedEventId,
        onEventChanged: (id) => setState(() => _selectedEventId = id),
        siteUrl: _siteUrl,
      ),
      EventsManagerTab(hostUser: widget.hostUser),
      GalleryManagerTab(hostUser: widget.hostUser),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Row(
          children: [
            Icon(Icons.auto_awesome_rounded, color: AppPalette.royalPlum, size: 20),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Krishna Events',
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Users & Admins',
            icon: const Icon(Icons.group_outlined),
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => UsersManagementScreen(
                    currentHost: widget.hostUser,
                    siteUrl: _siteUrl,
                  ),
                ),
              );
            },
          ),
          IconButton(
            tooltip: 'App Settings',
            icon: const Icon(Icons.settings_outlined),
            onPressed: _openHostSettings,
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: IndexedStack(index: _tabIndex, children: pages),
      ),
      bottomNavigationBar: NavigationBar(
        backgroundColor: AppPalette.champagneBlush,
        indicatorColor: AppPalette.royalPlum.withOpacity(0.15),
        selectedIndex: _tabIndex,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.qr_code_scanner_rounded),
            selectedIcon: Icon(Icons.qr_code_scanner_rounded, color: AppPalette.royalPlum),
            label: 'Scan',
          ),
          NavigationDestination(
            icon: Icon(Icons.fact_check_outlined),
            selectedIcon: Icon(Icons.fact_check_rounded, color: AppPalette.botanicalGreen),
            label: 'Check-In',
          ),
          NavigationDestination(
            icon: Icon(Icons.payments_outlined),
            selectedIcon: Icon(Icons.payments_rounded, color: AppPalette.royalPlum),
            label: 'Passes',
          ),
          NavigationDestination(
            icon: Icon(Icons.event_note_outlined),
            selectedIcon: Icon(Icons.event_note_rounded, color: AppPalette.royalPlum),
            label: 'Events',
          ),
          NavigationDestination(
            icon: Icon(Icons.photo_library_outlined),
            selectedIcon: Icon(Icons.photo_library_rounded, color: AppPalette.royalPlum),
            label: 'Gallery',
          ),
        ],
      ),
    );
  }
}

// ============================================================================
// 3. TAB 1: GATE BARCODE SCANNER FOR ENTRY ATTENDANCE
// ============================================================================

class GateScannerTab extends StatefulWidget {
  const GateScannerTab({
    super.key,
    required this.hostUser,
    required this.selectedEventId,
    required this.onEventChanged,
    required this.siteUrl,
  });

  final User hostUser;
  final String? selectedEventId;
  final ValueChanged<String?> onEventChanged;
  final String siteUrl;

  @override
  State<GateScannerTab> createState() => _GateScannerTabState();
}

class _GateScannerTabState extends State<GateScannerTab> {
  final MobileScannerController _scannerController = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
    formats: const [BarcodeFormat.code128, BarcodeFormat.qrCode, BarcodeFormat.all],
  );
  final TextEditingController _manualIdCtrl = TextEditingController();

  bool _processingScan = false;
  bool _torchOn = false;
  DateTime? _lastScanTime;
  String? _lastScannedCode;
  _ScanOutcome? _lastOutcome;

  @override
  void dispose() {
    _scannerController.dispose();
    _manualIdCtrl.dispose();
    super.dispose();
  }

  Future<void> _processTicketCode(String rawCode) async {
    final code = rawCode.trim();
    if (code.isEmpty || _processingScan) return;

    final now = DateTime.now();
    if (_lastScannedCode == code &&
        _lastScanTime != null &&
        now.difference(_lastScanTime!).inSeconds < 3) {
      return;
    }

    setState(() {
      _processingScan = true;
      _lastScannedCode = code;
      _lastScanTime = now;
    });

    try {
      final db = FirebaseFirestore.instance;
      final docRef = db.collection('registrations').doc(code);

      Map<String, dynamic>? checkedInRegData;
      final outcome = await db.runTransaction<_ScanOutcome>((tx) async {
        final snap = await tx.get(docRef);
        if (!snap.exists) {
          return _ScanOutcome(
            kind: _OutcomeKind.notFound,
            ticketCode: code,
            message: 'No ticket found for "$code".',
          );
        }

        final data = snap.data()!;
        final String status = (data['status'] ?? 'pending_approval').toString();
        final String guestName = (data['candidateName'] ?? 'Guest').toString();
        final String eventId = (data['eventId'] ?? '').toString();
        final String eventTitle = (data['eventTitle'] ?? '').toString();
        final int seats = (data['seats'] is num) ? (data['seats'] as num).toInt() : 1;
        final String attendanceStatus = (data['attendanceStatus'] ?? 'pending').toString();
        final String? checkedInAt = data['checkedInAt']?.toString();

        if (widget.selectedEventId != null &&
            widget.selectedEventId!.isNotEmpty &&
            eventId != widget.selectedEventId) {
          return _ScanOutcome(
            kind: _OutcomeKind.wrongEvent,
            ticketCode: code,
            guestName: guestName,
            eventTitle: eventTitle,
            seats: seats,
            message: 'This ticket is for "$eventTitle", not the selected event.',
          );
        }

        if (status != 'approved') {
          return _ScanOutcome(
            kind: _OutcomeKind.notApproved,
            ticketCode: code,
            guestName: guestName,
            eventTitle: eventTitle,
            seats: seats,
            message: 'This pass is not approved yet. Please approve payment first.',
          );
        }

        if (attendanceStatus == 'checked_in') {
          return _ScanOutcome(
            kind: _OutcomeKind.alreadyCheckedIn,
            ticketCode: code,
            guestName: guestName,
            eventTitle: eventTitle,
            seats: seats,
            timestampStr: checkedInAt,
            message: 'Already checked in at ${_formatArrivalTime(checkedInAt)}.',
          );
        }

        final checkInTime = DateTime.now().toIso8601String();
        tx.update(docRef, {
          'attendanceStatus': 'checked_in',
          'checkedInAt': checkInTime,
          'checkedInBy': widget.hostUser.email ?? widget.hostUser.displayName ?? 'Host',
          'updatedAt': checkInTime,
        });
        checkedInRegData = {
          ...data,
          'attendanceStatus': 'checked_in',
          'checkedInAt': checkInTime,
        };

        return _ScanOutcome(
          kind: _OutcomeKind.checkedInSuccess,
          ticketCode: code,
          guestName: guestName,
          eventTitle: eventTitle,
          seats: seats,
          timestampStr: checkInTime,
          message: 'Welcome $guestName! Entry marked ($seats guest${seats > 1 ? 's' : ''}).',
        );
      });

      if (mounted) {
        setState(() => _lastOutcome = outcome);
        if (outcome.kind == _OutcomeKind.alreadyCheckedIn) {
          await showDialog<void>(
            context: context,
            builder: (ctx) => AlertDialog(
              backgroundColor: AppPalette.warmIvory,
              title: Row(
                children: [
                  Icon(Icons.warning_amber_rounded, color: Colors.amber.shade800),
                  const SizedBox(width: 8),
                  const Expanded(child: Text('Already Checked In!')),
                ],
              ),
              content: Text(
                '${outcome.guestName ?? 'This guest'} (${outcome.seats ?? 1} seat(s)) already entered at ${_formatArrivalTime(outcome.timestampStr)}.\n\nTicket: ${outcome.ticketCode}',
              ),
              actions: [
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: AppPalette.royalPlum),
                  onPressed: () => Navigator.of(ctx).pop(),
                  child: const Text('OK'),
                ),
              ],
            ),
          );
        } else if (outcome.kind == _OutcomeKind.checkedInSuccess &&
            checkedInRegData != null) {
          unawaited(
            _sendGuestArrivedEmail(
              hostUser: widget.hostUser,
              siteUrl: widget.siteUrl,
              regId: code,
              regData: checkedInRegData!,
            ),
          );
        }
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _lastOutcome = _ScanOutcome(
            kind: _OutcomeKind.error,
            ticketCode: code,
            message: 'Could not verify ticket right now. Please try again.',
          );
        });
      }
    } finally {
      if (mounted) setState(() => _processingScan = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final screenH = MediaQuery.sizeOf(context).height;
    final double scannerHeight = (screenH * 0.34).clamp(210.0, 300.0);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _EventSelectorBar(
          selectedEventId: widget.selectedEventId,
          onChanged: widget.onEventChanged,
          label: 'Filter Gate by Event (Optional)',
        ),
        const SizedBox(height: 12),
        Container(
          height: scannerHeight,
          decoration: BoxDecoration(
            color: AppPalette.warmCharcoal,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppPalette.softSand, width: 2),
          ),
          clipBehavior: Clip.antiAlias,
          child: Stack(
            fit: StackFit.expand,
            children: [
              MobileScanner(
                controller: _scannerController,
                onDetect: (capture) {
                  for (final barcode in capture.barcodes) {
                    final raw = barcode.rawValue;
                    if (raw != null && raw.trim().isNotEmpty) {
                      _processTicketCode(raw);
                      break;
                    }
                  }
                },
              ),
              Center(
                child: FractionallySizedBox(
                  widthFactor: 0.72,
                  child: Container(
                    height: 110,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                        color: _processingScan
                            ? AppPalette.goldAccent
                            : AppPalette.champagneBlush,
                        width: 2.5,
                      ),
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 10,
                left: 10,
                right: 10,
                child: Row(
                  children: [
                    Expanded(
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.black54,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Text(
                            'Align ticket barcode inside frame',
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    IconButton.filled(
                      style: IconButton.styleFrom(backgroundColor: Colors.black54),
                      icon: Icon(
                        _torchOn ? Icons.flash_on_rounded : Icons.flash_off_rounded,
                        color: Colors.white,
                        size: 19,
                      ),
                      onPressed: () async {
                        await _scannerController.toggleTorch();
                        setState(() => _torchOn = !_torchOn);
                      },
                    ),
                    const SizedBox(width: 4),
                    IconButton.filled(
                      style: IconButton.styleFrom(backgroundColor: Colors.black54),
                      icon: const Icon(Icons.cameraswitch_rounded, color: Colors.white, size: 19),
                      onPressed: () => _scannerController.switchCamera(),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (_lastOutcome != null) ...[
          _ScanOutcomeCard(outcome: _lastOutcome!),
          const SizedBox(height: 12),
        ],
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppPalette.champagneBlush,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppPalette.softSand),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Enter Ticket Number Manually',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: AppPalette.royalPlum,
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _manualIdCtrl,
                      textCapitalization: TextCapitalization.characters,
                      decoration: const InputDecoration(hintText: 'e.g. SKE-2026-8412'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppPalette.botanicalGreen,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: _processingScan
                        ? null
                        : () {
                            _processTicketCode(_manualIdCtrl.text);
                            _manualIdCtrl.clear();
                          },
                    child: const Text('Check In', style: TextStyle(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Text(
          'Recent Arrivals',
          style: GoogleFonts.fraunces(
            fontSize: 18,
            fontWeight: FontWeight.bold,
            color: AppPalette.warmCharcoal,
          ),
        ),
        const SizedBox(height: 8),
        StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
          stream: FirebaseFirestore.instance
              .collection('registrations')
              .where('attendanceStatus', isEqualTo: 'checked_in')
              .limit(12)
              .snapshots(),
          builder: (context, snap) {
            if (!snap.hasData) {
              return const Padding(
                padding: EdgeInsets.all(16),
                child: Center(child: CircularProgressIndicator()),
              );
            }
            final docs = snap.data!.docs.toList()
              ..sort((a, b) => (b.data()['checkedInAt'] ?? '')
                  .toString()
                  .compareTo((a.data()['checkedInAt'] ?? '').toString()));

            if (docs.isEmpty) {
              return Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppPalette.champagneBlush,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppPalette.softSand),
                ),
                child: const Text(
                  'No arrivals recorded yet. Scan a guest ticket above to record entry time.',
                  style: TextStyle(fontSize: 13, color: AppPalette.mutedStone),
                ),
              );
            }

            return Column(
              children: docs.take(6).map((doc) {
                final d = doc.data();
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppPalette.softSand),
                  ),
                  child: Row(
                    children: [
                      const CircleAvatar(
                        radius: 17,
                        backgroundColor: AppPalette.botanicalGreen,
                        child: Icon(Icons.check_rounded, color: Colors.white, size: 17),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${d['candidateName'] ?? 'Guest'} (${d['seats'] ?? 1} seat${(d['seats'] ?? 1) > 1 ? 's' : ''})',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                            ),
                            Text(
                              '${doc.id} • ${d['eventTitle'] ?? ''}',
                              style: const TextStyle(fontSize: 11, color: AppPalette.mutedStone),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            _formatArrivalTime(d['checkedInAt']?.toString()),
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppPalette.botanicalGreen,
                            ),
                          ),
                          const Text(
                            'Arrived',
                            style: TextStyle(fontSize: 10, color: AppPalette.mutedStone),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              }).toList(),
            );
          },
        ),
      ],
    );
  }
}

enum _OutcomeKind {
  checkedInSuccess,
  alreadyCheckedIn,
  notApproved,
  wrongEvent,
  notFound,
  error,
}

class _ScanOutcome {
  _ScanOutcome({
    required this.kind,
    required this.ticketCode,
    required this.message,
    this.guestName,
    this.eventTitle,
    this.seats,
    this.timestampStr,
  });

  final _OutcomeKind kind;
  final String ticketCode;
  final String message;
  final String? guestName;
  final String? eventTitle;
  final int? seats;
  final String? timestampStr;
}

class _ScanOutcomeCard extends StatelessWidget {
  const _ScanOutcomeCard({required this.outcome});
  final _ScanOutcome outcome;

  @override
  Widget build(BuildContext context) {
    final bool isSuccess = outcome.kind == _OutcomeKind.checkedInSuccess;
    final bool isWarn = outcome.kind == _OutcomeKind.alreadyCheckedIn ||
        outcome.kind == _OutcomeKind.wrongEvent;

    final Color accent = isSuccess
        ? AppPalette.botanicalGreen
        : isWarn
            ? const Color(0xFFB45309)
            : Colors.red.shade700;

    final IconData icon = isSuccess
        ? Icons.verified_rounded
        : isWarn
            ? Icons.info_rounded
            : Icons.cancel_rounded;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: accent.withOpacity(0.1),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: accent.withOpacity(0.45), width: 1.5),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: accent, size: 28),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  outcome.message,
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: accent),
                ),
                const SizedBox(height: 3),
                Text(
                  'Ticket: ${outcome.ticketCode}${outcome.eventTitle != null ? ' • ${outcome.eventTitle}' : ''}',
                  style: const TextStyle(fontSize: 12, color: AppPalette.warmCharcoal),
                ),
                if (outcome.timestampStr != null)
                  Text(
                    'Time: ${_formatArrivalTime(outcome.timestampStr)}',
                    style: const TextStyle(fontSize: 11, color: AppPalette.mutedStone),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ============================================================================
// 4. TAB 2: ATTENDANCE TRACKER (WHO ARRIVED & WHEN)
// ============================================================================

class AttendanceTrackerTab extends StatefulWidget {
  const AttendanceTrackerTab({
    super.key,
    required this.hostUser,
    required this.selectedEventId,
    required this.onEventChanged,
    required this.siteUrl,
  });

  final User hostUser;
  final String? selectedEventId;
  final ValueChanged<String?> onEventChanged;
  final String siteUrl;

  @override
  State<AttendanceTrackerTab> createState() => _AttendanceTrackerTabState();
}

class _AttendanceTrackerTabState extends State<AttendanceTrackerTab> {
  String _filterMode = 'all';
  String _search = '';

  Future<void> _toggleManualAttendance(
    String regId,
    bool currentlyCheckedIn,
    Map<String, dynamic> regData,
  ) async {
    final guestName = (regData['candidateName'] ?? 'this guest').toString();
    if (currentlyCheckedIn) {
      final confirmUndo = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: AppPalette.warmIvory,
          title: const Text('Undo Check-In?'),
          content: Text(
            'Are you sure you want to undo arrival check-in for $guestName ($regId)?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: Colors.red.shade700),
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Yes, Undo'),
            ),
          ],
        ),
      );
      if (confirmUndo != true) return;
    }

    final now = DateTime.now().toIso8601String();
    await FirebaseFirestore.instance.collection('registrations').doc(regId).update({
      'attendanceStatus': currentlyCheckedIn ? 'pending' : 'checked_in',
      'checkedInAt': currentlyCheckedIn ? null : now,
      'checkedInBy': currentlyCheckedIn
          ? null
          : (widget.hostUser.email ?? widget.hostUser.displayName ?? 'Host'),
      'updatedAt': now,
    });

    if (!currentlyCheckedIn) {
      final sent = await _sendGuestArrivedEmail(
        hostUser: widget.hostUser,
        siteUrl: widget.siteUrl,
        regId: regId,
        regData: {...regData, 'checkedInAt': now},
      );
      if (mounted && sent) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: AppPalette.botanicalGreen,
            content: Text('$guestName checked in & welcome email sent!'),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _EventSelectorBar(
                selectedEventId: widget.selectedEventId,
                onChanged: widget.onEventChanged,
                label: 'Filter Attendance by Event',
              ),
              const SizedBox(height: 10),
              TextField(
                onChanged: (v) => setState(() => _search = v.trim().toLowerCase()),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search_rounded),
                  hintText: 'Search guest name, phone, or ticket...',
                ),
              ),
              const SizedBox(height: 10),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    _FilterChipBtn(
                      label: 'All Approved',
                      active: _filterMode == 'all',
                      onTap: () => setState(() => _filterMode = 'all'),
                    ),
                    const SizedBox(width: 8),
                    _FilterChipBtn(
                      label: 'Arrived',
                      active: _filterMode == 'checked_in',
                      color: AppPalette.botanicalGreen,
                      onTap: () => setState(() => _filterMode = 'checked_in'),
                    ),
                    const SizedBox(width: 8),
                    _FilterChipBtn(
                      label: 'Not Arrived',
                      active: _filterMode == 'pending',
                      onTap: () => setState(() => _filterMode = 'pending'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
            stream: FirebaseFirestore.instance
                .collection('registrations')
                .where('status', isEqualTo: 'approved')
                .snapshots(),
            builder: (context, snap) {
              if (!snap.hasData) {
                return const Center(child: CircularProgressIndicator());
              }

              final allApproved = snap.data!.docs.where((doc) {
                final d = doc.data();
                if (widget.selectedEventId != null &&
                    widget.selectedEventId!.isNotEmpty &&
                    d['eventId'] != widget.selectedEventId) {
                  return false;
                }
                if (_search.isNotEmpty) {
                  final hay =
                      '${doc.id} ${d['candidateName']} ${d['candidatePhone']} ${d['eventTitle']}'
                          .toLowerCase();
                  if (!hay.contains(_search)) return false;
                }
                return true;
              }).toList();

              final int totalGuests = allApproved.fold<int>(
                0,
                (total, doc) => total + ((doc.data()['seats'] as num?)?.toInt() ?? 1),
              );
              final int arrivedCount = allApproved
                  .where((doc) => doc.data()['attendanceStatus'] == 'checked_in')
                  .fold<int>(
                    0,
                    (total, doc) => total + ((doc.data()['seats'] as num?)?.toInt() ?? 1),
                  );

              final visible = allApproved.where((doc) {
                final isIn = doc.data()['attendanceStatus'] == 'checked_in';
                if (_filterMode == 'checked_in') return isIn;
                if (_filterMode == 'pending') return !isIn;
                return true;
              }).toList()
                ..sort((a, b) {
                  final aTime = (a.data()['checkedInAt'] ?? '').toString();
                  final bTime = (b.data()['checkedInAt'] ?? '').toString();
                  return bTime.compareTo(aTime);
                });

              return Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                    child: Row(
                      children: [
                        Expanded(
                          child: _StatPill(
                            title: 'Arrived',
                            value: '$arrivedCount',
                            color: AppPalette.botanicalGreen,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _StatPill(
                            title: 'Awaiting',
                            value: '${totalGuests - arrivedCount}',
                            color: AppPalette.royalPlum,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _StatPill(
                            title: 'Total',
                            value: '$totalGuests',
                            color: AppPalette.warmCharcoal,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: visible.isEmpty
                        ? const Center(
                            child: Text(
                              'No guests match this filter.',
                              style: TextStyle(color: AppPalette.mutedStone),
                            ),
                          )
                        : ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: visible.length,
                            itemBuilder: (ctx, i) {
                              final doc = visible[i];
                              final d = doc.data();
                              final bool checkedIn = d['attendanceStatus'] == 'checked_in';
                              final String? checkedInAt = d['checkedInAt']?.toString();

                              return Container(
                                margin: const EdgeInsets.only(bottom: 10),
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: AppPalette.champagneBlush,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(
                                    color: checkedIn
                                        ? AppPalette.botanicalGreen.withOpacity(0.45)
                                        : AppPalette.softSand,
                                  ),
                                ),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    CircleAvatar(
                                      radius: 20,
                                      backgroundColor: checkedIn
                                          ? AppPalette.botanicalGreen
                                          : AppPalette.softSand,
                                      child: Icon(
                                        checkedIn
                                            ? Icons.how_to_reg_rounded
                                            : Icons.schedule_rounded,
                                        color: checkedIn ? Colors.white : AppPalette.mutedStone,
                                        size: 20,
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            '${d['candidateName'] ?? 'Guest'} (${d['seats'] ?? 1} seat${(d['seats'] ?? 1) > 1 ? 's' : ''})',
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w700,
                                              fontSize: 14,
                                            ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            '${doc.id} • ${d['candidatePhone'] ?? ''}',
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              fontSize: 11,
                                              color: AppPalette.mutedStone,
                                            ),
                                          ),
                                          Text(
                                            d['eventTitle']?.toString() ?? '',
                                            style: const TextStyle(
                                              fontSize: 12,
                                              color: AppPalette.mutedStone,
                                            ),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                          if (checkedIn && checkedInAt != null) ...[
                                            const SizedBox(height: 4),
                                            Text(
                                              'Arrived: ${_formatArrivalTime(checkedInAt)}',
                                              style: const TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w700,
                                                color: AppPalette.botanicalGreen,
                                              ),
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    TextButton(
                                      onPressed: () => _toggleManualAttendance(
                                        doc.id,
                                        checkedIn,
                                        d,
                                      ),
                                      style: TextButton.styleFrom(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 10,
                                          vertical: 6,
                                        ),
                                      ),
                                      child: Text(
                                        checkedIn ? 'Undo' : 'Check In',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                          color: checkedIn
                                              ? AppPalette.mutedStone
                                              : AppPalette.botanicalGreen,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
                  ),
                ],
              );
            },
          ),
        ),
      ],
    );
  }
}

// ============================================================================
// 5. TAB 3: PAYMENT APPROVALS & TICKET RELEASES
// ============================================================================

class ApprovalsTab extends StatefulWidget {
  const ApprovalsTab({
    super.key,
    required this.hostUser,
    required this.selectedEventId,
    required this.onEventChanged,
    required this.siteUrl,
  });

  final User hostUser;
  final String? selectedEventId;
  final ValueChanged<String?> onEventChanged;
  final String siteUrl;

  @override
  State<ApprovalsTab> createState() => _ApprovalsTabState();
}

class _ApprovalsTabState extends State<ApprovalsTab> {
  String _statusFilter = 'pending_approval';
  String _search = '';

  Future<String> _resolveSiteUrl() => _resolveAppSiteUrl(widget.siteUrl);

  Future<void> _confirmAndDecline(
    String regId,
    Map<String, dynamic> regData,
  ) async {
    final reasonCtrl = TextEditingController(
      text: (regData['rejectionReason'] ?? 'Payment could not be confirmed').toString(),
    );
    final guestName = (regData['candidateName'] ?? 'Guest').toString();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppPalette.warmIvory,
        title: Text('Decline $guestName?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'A decline notification email will be sent to the guest.',
              style: TextStyle(fontSize: 12, color: AppPalette.mutedStone),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: reasonCtrl,
              maxLines: 2,
              decoration: const InputDecoration(labelText: 'Reason'),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.red.shade700),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Confirm Decline'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    await _updateStatus(regId, 'rejected', regData, reasonCtrl.text.trim());
  }

  Future<void> _confirmAndApprove(
    String regId,
    Map<String, dynamic> regData, {
    bool requireConfirm = false,
  }) async {
    if (requireConfirm) {
      final guestName = (regData['candidateName'] ?? 'this guest').toString();
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: AppPalette.warmIvory,
          title: const Text('Approve This Pass?'),
          content: Text(
            'Move $guestName ($regId) to Approved and email their downloadable entry pass?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: AppPalette.botanicalGreen),
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Approve & Email'),
            ),
          ],
        ),
      );
      if (ok != true) return;
    }
    await _updateStatus(regId, 'approved', regData);
  }

  Future<void> _confirmMoveToPending(
    String regId,
    Map<String, dynamic> regData,
  ) async {
    final guestName = (regData['candidateName'] ?? 'this guest').toString();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppPalette.warmIvory,
        title: const Text('Move Back to Pending?'),
        content: Text('Reset $guestName ($regId) to Pending Approval?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppPalette.royalPlum),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Move to Pending'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    await _updateStatus(regId, 'pending_approval', regData);
  }

  Future<void> _updateStatus(
    String regId,
    String nextStatus, [
    Map<String, dynamic>? regData,
    String? reason,
  ]) async {
    final now = DateTime.now().toIso8601String();
    final effectiveReason = reason?.trim().isNotEmpty == true
        ? reason!.trim()
        : 'Payment could not be confirmed';

    await FirebaseFirestore.instance.collection('registrations').doc(regId).update({
      'status': nextStatus,
      'approvedAt': nextStatus == 'approved' ? now : null,
      'approvedBy': widget.hostUser.email ?? widget.hostUser.displayName ?? 'Host',
      'rejectionReason': nextStatus == 'rejected' ? effectiveReason : null,
      'updatedAt': now,
    });

    if (nextStatus != 'approved' && nextStatus != 'rejected') {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Moved back to Pending Approval.')),
        );
      }
      return;
    }

    final payloadReg = <String, dynamic>{
      ...?regData,
      'id': regId,
      'status': nextStatus,
      if (nextStatus == 'rejected') 'rejectionReason': effectiveReason,
    };
    payloadReg.remove('candidateRef');

    final path = nextStatus == 'approved'
        ? '/api/notifications/registration-approved'
        : '/api/notifications/registration-declined';

    final resolvedUrl = await _resolveSiteUrl();
    if (resolvedUrl.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              nextStatus == 'approved'
                  ? 'Pass approved! Set Website URL in Settings to email ticket.'
                  : 'Pass declined! Set Website URL in Settings to send email.',
            ),
          ),
        );
      }
      return;
    }

    final result = await _postSiteJsonApi(
      user: widget.hostUser,
      preferredSiteUrl: resolvedUrl,
      path: path,
      body: {
        'registrationId': regId,
        'siteUrl': resolvedUrl,
        if (nextStatus == 'rejected') 'reason': effectiveReason,
        'registration': payloadReg,
      },
      timeout: const Duration(seconds: 30),
    );

    if (!mounted) return;
    if (result.ok) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: nextStatus == 'approved'
              ? AppPalette.botanicalGreen
              : AppPalette.royalPlum,
          content: Text(
            nextStatus == 'approved'
                ? 'Pass approved & ticket emailed to guest!'
                : 'Pass declined & update emailed to guest.',
          ),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Status updated. ${result.errorMessage}')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _EventSelectorBar(
                selectedEventId: widget.selectedEventId,
                onChanged: widget.onEventChanged,
                label: 'Filter Passes by Event',
              ),
              const SizedBox(height: 10),
              TextField(
                onChanged: (v) => setState(() => _search = v.trim().toLowerCase()),
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search_rounded),
                  hintText: 'Search guest name, ticket, or Transaction ID...',
                ),
              ),
              const SizedBox(height: 10),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    _FilterChipBtn(
                      label: 'Pending',
                      active: _statusFilter == 'pending_approval',
                      onTap: () => setState(() => _statusFilter = 'pending_approval'),
                    ),
                    const SizedBox(width: 8),
                    _FilterChipBtn(
                      label: 'Approved',
                      active: _statusFilter == 'approved',
                      color: AppPalette.botanicalGreen,
                      onTap: () => setState(() => _statusFilter = 'approved'),
                    ),
                    const SizedBox(width: 8),
                    _FilterChipBtn(
                      label: 'Declined',
                      active: _statusFilter == 'rejected',
                      color: Colors.red.shade700,
                      onTap: () => setState(() => _statusFilter = 'rejected'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
            stream: FirebaseFirestore.instance
                .collection('registrations')
                .where('status', isEqualTo: _statusFilter)
                .snapshots(),
            builder: (context, snap) {
              if (!snap.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              final docs = snap.data!.docs.where((doc) {
                final d = doc.data();
                if (widget.selectedEventId != null &&
                    widget.selectedEventId!.isNotEmpty &&
                    d['eventId'] != widget.selectedEventId) {
                  return false;
                }
                if (_search.isEmpty) return true;
                final hay =
                    '${doc.id} ${d['candidateName']} ${d['candidateEmail']} ${d['candidatePhone']} ${d['transactionId']} ${d['eventTitle']}'
                        .toLowerCase();
                return hay.contains(_search);
              }).toList()
                ..sort((a, b) => (b.data()['createdAt'] ?? '')
                    .toString()
                    .compareTo((a.data()['createdAt'] ?? '').toString()));

              if (docs.isEmpty) {
                return const Center(
                  child: Text(
                    'No bookings in this list.',
                    style: TextStyle(color: AppPalette.mutedStone),
                  ),
                );
              }

              return ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: docs.length,
                itemBuilder: (ctx, idx) {
                  final doc = docs[idx];
                  final d = doc.data();
                  final String txnId = (d['transactionId'] ?? '').toString();
                  final String submittedAt =
                      (d['paymentSubmittedAt'] ?? d['createdAt'] ?? '').toString();
                  final String submittedLabel = _formatSubmissionDateTime(submittedAt);
                  final num amount = (d['amountPaid'] as num?) ?? 0;

                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppPalette.champagneBlush,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppPalette.softSand),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                doc.id,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: AppPalette.royalPlum,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              amount > 0 ? '₹$amount' : 'Free Pass',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 15,
                                color: AppPalette.warmCharcoal,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          '${d['candidateName'] ?? 'Guest'} • ${d['seats'] ?? 1} seat(s)',
                          style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                        ),
                        Text(
                          d['eventTitle']?.toString() ?? '',
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Phone: ${d['candidatePhone'] ?? '—'}',
                          style: const TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                        ),
                        if ((d['candidateEmail'] ?? '').toString().isNotEmpty)
                          Text(
                            'Email: ${d['candidateEmail']}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                          ),
                        if (txnId.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: AppPalette.softSand),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Transaction ID: $txnId',
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                if (submittedLabel != '—') ...[
                                  const SizedBox(height: 3),
                                  Row(
                                    children: [
                                      const Icon(
                                        Icons.schedule_rounded,
                                        size: 13,
                                        color: AppPalette.royalPlum,
                                      ),
                                      const SizedBox(width: 4),
                                      Expanded(
                                        child: Text(
                                          'Submitted: $submittedLabel',
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w600,
                                            color: AppPalette.mutedStone,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ] else if (submittedLabel != '—') ...[
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(
                                Icons.schedule_rounded,
                                size: 13,
                                color: AppPalette.mutedStone,
                              ),
                              const SizedBox(width: 4),
                              Expanded(
                                child: Text(
                                  'Submitted: $submittedLabel',
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppPalette.mutedStone,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                        const SizedBox(height: 12),
                        if (_statusFilter == 'pending_approval')
                          Row(
                            children: [
                              Expanded(
                                child: FilledButton.icon(
                                  style: FilledButton.styleFrom(
                                    backgroundColor: AppPalette.botanicalGreen,
                                    foregroundColor: Colors.white,
                                  ),
                                  onPressed: () => _confirmAndApprove(doc.id, d),
                                  icon: const Icon(Icons.check_circle_outline, size: 17),
                                  label: const Text(
                                    'Approve Pass',
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: Colors.red.shade700,
                                  side: BorderSide(color: Colors.red.shade300),
                                ),
                                onPressed: () => _confirmAndDecline(doc.id, d),
                                child: const Text('Decline'),
                              ),
                            ],
                          )
                        else if (_statusFilter == 'approved')
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () => _confirmMoveToPending(doc.id, d),
                                  icon: const Icon(Icons.history_rounded, size: 16),
                                  label: const Text('Move to Pending'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: Colors.red.shade700,
                                  side: BorderSide(color: Colors.red.shade300),
                                ),
                                onPressed: () => _confirmAndDecline(doc.id, d),
                                child: const Text('Decline'),
                              ),
                            ],
                          )
                        else
                          Row(
                            children: [
                              Expanded(
                                child: FilledButton.icon(
                                  style: FilledButton.styleFrom(
                                    backgroundColor: AppPalette.botanicalGreen,
                                    foregroundColor: Colors.white,
                                  ),
                                  onPressed: () => _confirmAndApprove(
                                    doc.id,
                                    d,
                                    requireConfirm: true,
                                  ),
                                  icon: const Icon(Icons.check_circle_outline, size: 17),
                                  label: const Text(
                                    'Approve Pass',
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              OutlinedButton(
                                onPressed: () => _confirmMoveToPending(doc.id, d),
                                child: const Text('Pending'),
                              ),
                            ],
                          ),
                      ],
                    ),
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }
}

// ============================================================================
// 6. TAB 4: EVENTS MANAGER (CREATE, EDIT, DELETE & COVER PHOTOS)
// ============================================================================

class EventsManagerTab extends StatefulWidget {
  const EventsManagerTab({
    super.key,
    required this.hostUser,
  });

  final User hostUser;

  @override
  State<EventsManagerTab> createState() => _EventsManagerTabState();
}

class _EventsManagerTabState extends State<EventsManagerTab> {
  Future<void> _deleteEvent(String eventId, String title) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppPalette.warmIvory,
        title: const Text('Remove Event?'),
        content: Text('Are you sure you want to remove "$title"?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.red.shade700),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (confirm == true) {
      await FirebaseFirestore.instance.collection('events').doc(eventId).delete();
    }
  }

  Future<void> _openEventEditor({DocumentSnapshot<Map<String, dynamic>>? existing}) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppPalette.warmIvory,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (ctx) => _EventEditorSheet(
        hostUser: widget.hostUser,
        existingDoc: existing,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppPalette.royalPlum,
        foregroundColor: Colors.white,
        onPressed: () => _openEventEditor(),
        icon: const Icon(Icons.add_rounded),
        label: const Text('New Event'),
      ),
      body: StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
        stream: FirebaseFirestore.instance.collection('events').snapshots(),
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final docs = snap.data!.docs.toList()
            ..sort((a, b) => (a.data()['date'] ?? '')
                .toString()
                .compareTo((b.data()['date'] ?? '').toString()));

          if (docs.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.event_available_rounded,
                        size: 46, color: AppPalette.royalPlum),
                    const SizedBox(height: 12),
                    Text(
                      'No Events Published Yet',
                      style: GoogleFonts.fraunces(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Tap "New Event" below to publish your first gathering on the website.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: AppPalette.mutedStone, fontSize: 13),
                    ),
                  ],
                ),
              ),
            );
          }

          return ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 88),
            itemCount: docs.length,
            itemBuilder: (ctx, idx) {
              final doc = docs[idx];
              final d = doc.data();
              final String title = (d['title'] ?? 'Untitled Event').toString();
              final String category = (d['category'] ?? 'Kitty Party').toString();
              final String date = (d['date'] ?? '').toString();
              final String venue = (d['venueName'] ?? '').toString();
              final num price = (d['price'] as num?) ?? 0;
              final num booked = (d['bookedSeats'] as num?) ?? 0;
              final num cap = (d['capacity'] as num?) ?? 0;
              final String rawCover = (d['coverImageUrl'] ?? '').toString();
              final String? coverUrl = _resolveDisplayUrl(rawCover);

              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                decoration: BoxDecoration(
                  color: AppPalette.champagneBlush,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppPalette.softSand),
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (coverUrl != null)
                      SizedBox(
                        height: 130,
                        width: double.infinity,
                        child: Image.network(
                          coverUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            color: AppPalette.softSand,
                            child: const Icon(Icons.image_outlined,
                                color: AppPalette.mutedStone),
                          ),
                        ),
                      ),
                    Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              _SmallTag(text: category, color: AppPalette.royalPlum),
                              if (d['isDaytimeOutdoor'] == true)
                                const _SmallTag(
                                  text: 'Daytime Outdoor',
                                  color: AppPalette.botanicalGreen,
                                ),
                              _SmallTag(
                                text: price > 0 ? '₹$price' : 'Free',
                                color: AppPalette.warmCharcoal,
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            title,
                            style: GoogleFonts.fraunces(
                              fontSize: 17,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '$date • $venue',
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  '$booked / $cap spots filled',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: AppPalette.botanicalGreen,
                                  ),
                                ),
                              ),
                              TextButton.icon(
                                onPressed: () => _openEventEditor(existing: doc),
                                icon: const Icon(Icons.edit_outlined, size: 17),
                                label: const Text('Edit'),
                              ),
                              IconButton(
                                onPressed: () => _deleteEvent(doc.id, title),
                                icon: Icon(Icons.delete_outline_rounded,
                                    color: Colors.red.shade700, size: 20),
                                tooltip: 'Remove Event',
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class _EventEditorSheet extends StatefulWidget {
  const _EventEditorSheet({
    required this.hostUser,
    this.existingDoc,
  });

  final User hostUser;
  final DocumentSnapshot<Map<String, dynamic>>? existingDoc;

  @override
  State<_EventEditorSheet> createState() => _EventEditorSheetState();
}

class _EventEditorSheetState extends State<_EventEditorSheet> {
  late final TextEditingController _titleCtrl;
  late final TextEditingController _subtitleCtrl;
  late final TextEditingController _venueCtrl;
  late final TextEditingController _addressCtrl;
  late final TextEditingController _cityCtrl;
  late final TextEditingController _dateCtrl;
  late final TextEditingController _timeCtrl;
  late final TextEditingController _priceCtrl;
  late final TextEditingController _capacityCtrl;
  late final TextEditingController _upiCtrl;
  late final TextEditingController _dressCtrl;
  late final TextEditingController _descCtrl;
  late final TextEditingController _coverUrlCtrl;

  late String _category;
  late bool _daytimeOutdoor;
  List<String> _extraImages = [];
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final d = widget.existingDoc?.data() ?? {};
    _titleCtrl = TextEditingController(text: (d['title'] ?? '').toString());
    _subtitleCtrl = TextEditingController(text: (d['subtitle'] ?? '').toString());
    _venueCtrl = TextEditingController(text: (d['venueName'] ?? '').toString());
    _addressCtrl = TextEditingController(text: (d['venueAddress'] ?? '').toString());
    _cityCtrl = TextEditingController(text: (d['city'] ?? 'Jabalpur').toString());
    _dateCtrl = TextEditingController(text: (d['date'] ?? '2027-02-14').toString());
    _timeCtrl = TextEditingController(text: (d['time'] ?? '12:00 PM – 4:00 PM').toString());
    _priceCtrl = TextEditingController(text: (d['price'] ?? 850).toString());
    _capacityCtrl = TextEditingController(text: (d['capacity'] ?? 50).toString());
    _upiCtrl = TextEditingController(text: (d['upiId'] ?? '').toString());
    _dressCtrl = TextEditingController(text: (d['dressCode'] ?? '').toString());
    _descCtrl = TextEditingController(text: (d['description'] ?? '').toString());
    _coverUrlCtrl = TextEditingController(text: (d['coverImageUrl'] ?? '').toString());

    final cat = (d['category'] ?? 'Kitty Party').toString();
    _category = kEventCategories.contains(cat) ? cat : kEventCategories.first;
    _daytimeOutdoor = d['isDaytimeOutdoor'] == true;
    final coverStr = _coverUrlCtrl.text.trim();
    final imgs = d['images'];
    if (imgs is List) {
      _extraImages = imgs
          .map((e) => e.toString())
          .where((e) => e.isNotEmpty && e != coverStr)
          .toList();
    }
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _subtitleCtrl.dispose();
    _venueCtrl.dispose();
    _addressCtrl.dispose();
    _cityCtrl.dispose();
    _dateCtrl.dispose();
    _timeCtrl.dispose();
    _priceCtrl.dispose();
    _capacityCtrl.dispose();
    _upiCtrl.dispose();
    _dressCtrl.dispose();
    _descCtrl.dispose();
    _coverUrlCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickAndUploadPhoto({
    required bool asCover,
    int? replaceIndex,
  }) async {
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (picked == null) return;
    setState(() => _busy = true);
    try {
      final result = await _uploadToGoogleDrive(
        file: File(picked.path),
        folderCategory: 'events',
      );
      if (mounted) {
        setState(() {
          if (asCover) {
            _coverUrlCtrl.text = result.proxyUrl;
          } else if (replaceIndex != null &&
              replaceIndex >= 0 &&
              replaceIndex < _extraImages.length) {
            _extraImages[replaceIndex] = result.proxyUrl;
          } else {
            _extraImages.add(result.proxyUrl);
          }
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              asCover
                  ? 'Cover photo updated!'
                  : replaceIndex != null
                      ? 'Event photo replaced!'
                      : 'Photo added to event!',
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        final msg = e.toString().replaceFirst('Exception: ', '');
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Photo upload failed: $msg')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _saveEvent() async {
    if (_titleCtrl.text.trim().isEmpty || _venueCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter an event title and venue.')),
      );
      return;
    }

    setState(() => _busy = true);
    try {
      final isEdit = widget.existingDoc != null;
      final id = isEdit
          ? widget.existingDoc!.id
          : 'evt-${DateTime.now().millisecondsSinceEpoch}';
      final existingData = widget.existingDoc?.data() ?? {};

      final slugBase = _titleCtrl.text
          .trim()
          .toLowerCase()
          .replaceAll(RegExp(r'[^a-z0-9]+'), '-')
          .replaceAll(RegExp(r'^-|-$'), '');
      final int price = int.tryParse(_priceCtrl.text.trim()) ?? 0;
      final int cap = int.tryParse(_capacityCtrl.text.trim()) ?? 50;
      final cover = _coverUrlCtrl.text.trim().isNotEmpty
          ? _coverUrlCtrl.text.trim()
          : '/images/hero-celebration.jpg';

      final images = <String>{cover, ..._extraImages}.toList();

      await FirebaseFirestore.instance.collection('events').doc(id).set({
        'id': id,
        'slug': isEdit
            ? (existingData['slug'] ?? slugBase)
            : '$slugBase-${id.substring(id.length - 4)}',
        'title': _titleCtrl.text.trim(),
        'subtitle': _subtitleCtrl.text.trim().isNotEmpty
            ? _subtitleCtrl.text.trim()
            : '$_category at ${_venueCtrl.text.trim()}',
        'category': _category,
        'description': _descCtrl.text.trim().isNotEmpty
            ? _descCtrl.text.trim()
            : 'Curated social gathering by Krishna Events.',
        'highlights': existingData['highlights'] ??
            [
              'Curated hospitality & refreshments',
              'Group games & candid photography',
              'Quick gate pass check-in',
            ],
        'date': _dateCtrl.text.trim(),
        'time': _timeCtrl.text.trim(),
        'isDaytimeOutdoor': _daytimeOutdoor,
        'venueName': _venueCtrl.text.trim(),
        'venueAddress': _addressCtrl.text.trim().isNotEmpty
            ? _addressCtrl.text.trim()
            : '${_venueCtrl.text.trim()}, ${_cityCtrl.text.trim()}',
        'city': _cityCtrl.text.trim(),
        'coverImageUrl': cover,
        'images': images,
        'price': price,
        'upiId': _upiCtrl.text.trim(),
        'upiName': 'Krishna Events',
        'capacity': cap,
        'bookedSeats': existingData['bookedSeats'] ?? 0,
        'requiresApproval': price > 0,
        'dressCode': _dressCtrl.text.trim(),
        'status': existingData['status'] ?? 'upcoming',
        'createdBy': existingData['createdBy'] ?? widget.hostUser.uid,
        'createdAt': existingData['createdAt'] ?? DateTime.now().toIso8601String(),
      }, SetOptions(merge: true));

      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(isEdit ? 'Event updated!' : 'Event published!')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.88),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      widget.existingDoc == null ? 'Publish New Event' : 'Edit Event',
                      style: GoogleFonts.fraunces(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _titleCtrl,
                decoration: const InputDecoration(labelText: 'Event Title *'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _subtitleCtrl,
                decoration: const InputDecoration(labelText: 'Short Tagline'),
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String>(
                value: _category,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Category'),
                items: kEventCategories
                    .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setState(() => _category = v);
                },
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _dateCtrl,
                      decoration: const InputDecoration(labelText: 'Date (YYYY-MM-DD)'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _timeCtrl,
                      decoration: const InputDecoration(labelText: 'Time'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _venueCtrl,
                      decoration: const InputDecoration(labelText: 'Venue Name *'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _cityCtrl,
                      decoration: const InputDecoration(labelText: 'City'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _addressCtrl,
                decoration: const InputDecoration(labelText: 'Full Venue Address'),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _priceCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Price (₹, 0 = Free)'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _capacityCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Total Seats'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _upiCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Custom UPI ID (Optional)',
                        hintText: 'Uses Global UPI from Settings',
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _dressCtrl,
                      decoration: const InputDecoration(labelText: 'Dress Code'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _coverUrlCtrl,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(labelText: 'Cover Photo Link'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    style: IconButton.styleFrom(backgroundColor: AppPalette.royalPlum),
                    onPressed: _busy ? null : () => _pickAndUploadPhoto(asCover: true),
                    icon: const Icon(Icons.add_photo_alternate_rounded, color: Colors.white),
                    tooltip: 'Pick / Change Cover Photo',
                  ),
                ],
              ),
              if (_resolveDisplayUrl(_coverUrlCtrl.text.trim()) != null) ...[
                const SizedBox(height: 10),
                Container(
                  decoration: BoxDecoration(
                    color: AppPalette.champagneBlush,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppPalette.softSand),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SizedBox(
                        height: 130,
                        child: Image.network(
                          _resolveDisplayUrl(_coverUrlCtrl.text.trim())!,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            color: AppPalette.softSand,
                            child: const Icon(Icons.broken_image_outlined),
                          ),
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        child: Row(
                          children: [
                            const Expanded(
                              child: Text(
                                'Cover Photo Preview',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: AppPalette.royalPlum,
                                ),
                              ),
                            ),
                            TextButton.icon(
                              onPressed: _busy ? null : () => _pickAndUploadPhoto(asCover: true),
                              icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                              label: const Text('Change', style: TextStyle(fontSize: 12)),
                            ),
                            TextButton.icon(
                              onPressed: _busy
                                  ? null
                                  : () => setState(() => _coverUrlCtrl.clear()),
                              icon: Icon(Icons.delete_outline_rounded,
                                  size: 16, color: Colors.red.shade700),
                              label: Text(
                                'Remove',
                                style: TextStyle(fontSize: 12, color: Colors.red.shade700),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'More Event Photos (${_extraImages.length})',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: AppPalette.warmCharcoal,
                      ),
                    ),
                  ),
                  OutlinedButton.icon(
                    onPressed: _busy ? null : () => _pickAndUploadPhoto(asCover: false),
                    icon: const Icon(Icons.add_a_photo_outlined, size: 16),
                    label: const Text('Add Photo'),
                  ),
                ],
              ),
              if (_extraImages.isNotEmpty) ...[
                const SizedBox(height: 8),
                SizedBox(
                  height: 116,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _extraImages.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 10),
                    itemBuilder: (ctx, i) {
                      final raw = _extraImages[i];
                      final disp = _resolveDisplayUrl(raw);
                      return Container(
                        width: 112,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppPalette.softSand),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            if (disp != null)
                              Image.network(
                                disp,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) => const Icon(Icons.image_outlined),
                              )
                            else
                              const Icon(Icons.image_outlined),
                            Positioned(
                              top: 4,
                              right: 4,
                              child: InkWell(
                                onTap: _busy
                                    ? null
                                    : () => setState(() => _extraImages.removeAt(i)),
                                child: const CircleAvatar(
                                  radius: 12,
                                  backgroundColor: Colors.black54,
                                  child: Icon(Icons.close_rounded,
                                      size: 14, color: Colors.white),
                                ),
                              ),
                            ),
                            Positioned(
                              left: 4,
                              right: 4,
                              bottom: 4,
                              child: Row(
                                children: [
                                  Expanded(
                                    child: InkWell(
                                      onTap: _busy
                                          ? null
                                          : () => _pickAndUploadPhoto(
                                                asCover: false,
                                                replaceIndex: i,
                                              ),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(vertical: 3),
                                        decoration: BoxDecoration(
                                          color: Colors.black.withOpacity(0.68),
                                          borderRadius: BorderRadius.circular(6),
                                        ),
                                        child: const Text(
                                          'Change',
                                          textAlign: TextAlign.center,
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: 10,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  InkWell(
                                    onTap: _busy
                                        ? null
                                        : () {
                                            setState(() {
                                              final prevCover = _coverUrlCtrl.text.trim();
                                              _coverUrlCtrl.text = raw;
                                              _extraImages.removeAt(i);
                                              if (prevCover.isNotEmpty &&
                                                  !prevCover.startsWith('/images/')) {
                                                _extraImages.add(prevCover);
                                              }
                                            });
                                          },
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 6, vertical: 3),
                                      decoration: BoxDecoration(
                                        color: AppPalette.royalPlum.withOpacity(0.9),
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: const Text(
                                        'Cover',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 10,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
              ],
              const SizedBox(height: 10),
              TextField(
                controller: _descCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'Event Details'),
              ),
              SwitchListTile(
                value: _daytimeOutdoor,
                activeColor: AppPalette.botanicalGreen,
                contentPadding: EdgeInsets.zero,
                title: const Text(
                  'Daytime / Outdoor Event',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                ),
                onChanged: (v) => setState(() => _daytimeOutdoor = v),
              ),
              const SizedBox(height: 8),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: AppPalette.royalPlum,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
                ),
                onPressed: _busy ? null : _saveEvent,
                child: _busy
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : Text(
                        widget.existingDoc == null ? 'Publish Event' : 'Save Changes',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================================
// 7. TAB 5: GALLERY MANAGER (SYNCED WITH WEBSITE GALLERY)
// ============================================================================

class GalleryManagerTab extends StatefulWidget {
  const GalleryManagerTab({
    super.key,
    required this.hostUser,
  });

  final User hostUser;

  @override
  State<GalleryManagerTab> createState() => _GalleryManagerTabState();
}

class _GalleryManagerTabState extends State<GalleryManagerTab> {
  String _typeFilter = 'all';
  String _occasionFilter = 'All';

  Future<void> _openAddMediaSheet() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppPalette.warmIvory,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (ctx) => _AddGalleryMediaSheet(
        hostUser: widget.hostUser,
      ),
    );
  }

  Future<void> _deleteMediaItem(String id, String title, [String? driveFileId]) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppPalette.warmIvory,
        title: const Text('Delete Memory?'),
        content: Text('Remove "$title" from the website gallery?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.red.shade700),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok == true) {
      if (driveFileId != null && driveFileId.isNotEmpty) {
        await _deleteFromGoogleDrive(driveFileId);
      }
      await FirebaseFirestore.instance.collection('media').doc(id).delete();
    }
  }

  void _openEditMediaSheet(String docId, Map<String, dynamic> d) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppPalette.warmIvory,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (_) => _EditGalleryMediaSheet(
        docId: docId,
        data: d,
        previewUrl: _resolveDisplayUrl(
          (d['thumbnailUrl'] ?? d['url'] ?? '').toString(),
        ),
      ),
    );
  }

  void _openPreview(String docId, Map<String, dynamic> d) {
    final String title = (d['title'] ?? 'Celebration Moment').toString();
    final String caption = (d['caption'] ?? '').toString();
    final String type = (d['type'] ?? 'photo').toString();
    final String occasionTag = (d['occasionTag'] ?? '').toString();
    final String eventName = (d['eventName'] ?? '').toString();
    final String? thumb = _resolveDisplayUrl(
      (d['thumbnailUrl'] ?? d['url'] ?? '').toString(),
    );
    final bool showInHero = type == 'photo' && d['showInHero'] == true;

    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: AppPalette.warmIvory,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (thumb != null)
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(22)),
                  child: AspectRatio(
                    aspectRatio: 4 / 3,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        Image.network(
                          thumb,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            color: AppPalette.champagneBlush,
                            child: const Icon(Icons.photo_outlined, size: 42),
                          ),
                        ),
                        if (type == 'video')
                          const Center(
                            child: CircleAvatar(
                              radius: 26,
                              backgroundColor: AppPalette.royalPlum,
                              child: Icon(Icons.play_arrow_rounded,
                                  color: Colors.white, size: 32),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: GoogleFonts.fraunces(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    if (occasionTag.isNotEmpty || eventName.isNotEmpty || showInHero) ...[
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          if (occasionTag.isNotEmpty)
                            _SmallTag(
                              text: occasionTag,
                              color: AppPalette.royalPlum,
                            ),
                          if (eventName.isNotEmpty)
                            _SmallTag(
                              text: eventName,
                              color: AppPalette.mutedStone,
                            ),
                          if (showInHero)
                            const _SmallTag(
                              text: 'Website Hero',
                              color: AppPalette.goldAccent,
                            ),
                        ],
                      ),
                    ],
                    if (caption.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Text(
                        caption,
                        style: const TextStyle(fontSize: 13, color: AppPalette.mutedStone),
                      ),
                    ],
                    const SizedBox(height: 14),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        OutlinedButton.icon(
                          onPressed: () {
                            Navigator.of(ctx).pop();
                            _openEditMediaSheet(docId, d);
                          },
                          icon: const Icon(Icons.edit_outlined, size: 16),
                          label: const Text('Edit Details'),
                        ),
                        const SizedBox(width: 8),
                        TextButton(
                          onPressed: () => Navigator.of(ctx).pop(),
                          child: const Text('Close'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final screenW = MediaQuery.sizeOf(context).width;
    final int gridCols = screenW >= 720 ? 3 : 2;

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppPalette.royalPlum,
        foregroundColor: Colors.white,
        onPressed: _openAddMediaSheet,
        icon: const Icon(Icons.add_a_photo_rounded),
        label: const Text('Add Photo / Video'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _FilterChipBtn(
                        label: 'All',
                        active: _typeFilter == 'all',
                        onTap: () => setState(() => _typeFilter = 'all'),
                      ),
                      const SizedBox(width: 8),
                      _FilterChipBtn(
                        label: 'Photos',
                        active: _typeFilter == 'photo',
                        color: AppPalette.botanicalGreen,
                        onTap: () => setState(() => _typeFilter = 'photo'),
                      ),
                      const SizedBox(width: 8),
                      _FilterChipBtn(
                        label: 'Videos',
                        active: _typeFilter == 'video',
                        onTap: () => setState(() => _typeFilter = 'video'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: ['All', ...kEventCategories].map((occ) {
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: _FilterChipBtn(
                          label: occ,
                          active: _occasionFilter == occ,
                          color: AppPalette.botanicalGreen,
                          onTap: () => setState(() => _occasionFilter = occ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
              stream: FirebaseFirestore.instance.collection('media').snapshots(),
              builder: (context, snap) {
                if (!snap.hasData) {
                  return const Center(child: CircularProgressIndicator());
                }
                final docs = snap.data!.docs.where((doc) {
                  final d = doc.data();
                  if (_typeFilter != 'all' && d['type'] != _typeFilter) return false;
                  if (_occasionFilter != 'All' && d['occasionTag'] != _occasionFilter) {
                    return false;
                  }
                  return true;
                }).toList()
                  ..sort((a, b) => (b.data()['createdAt'] ?? '')
                      .toString()
                      .compareTo((a.data()['createdAt'] ?? '').toString()));

                if (docs.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.photo_library_outlined,
                              size: 46, color: AppPalette.royalPlum),
                          const SizedBox(height: 12),
                          Text(
                            'Gallery is Empty',
                            style: GoogleFonts.fraunces(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Add celebration photos and videos here to showcase them on the website.',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: AppPalette.mutedStone, fontSize: 13),
                          ),
                        ],
                      ),
                    ),
                  );
                }

                return GridView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 88),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: gridCols,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 12,
                    childAspectRatio: 0.84,
                  ),
                  itemCount: docs.length,
                  itemBuilder: (ctx, idx) {
                    final doc = docs[idx];
                    final d = doc.data();
                    final String title = (d['title'] ?? 'Memory').toString();
                    final String type = (d['type'] ?? 'photo').toString();
                    final String tag = (d['occasionTag'] ?? '').toString();
                    final bool showInHero = type == 'photo' && d['showInHero'] == true;
                    final String? thumb = _resolveDisplayUrl(
                      (d['thumbnailUrl'] ?? d['url'] ?? '').toString(),
                    );

                    return InkWell(
                      borderRadius: BorderRadius.circular(18),
                      onTap: () => _openPreview(doc.id, d),
                      child: Container(
                        decoration: BoxDecoration(
                          color: AppPalette.champagneBlush,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: AppPalette.softSand),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Expanded(
                              child: Stack(
                                fit: StackFit.expand,
                                children: [
                                  if (thumb != null)
                                    Image.network(
                                      thumb,
                                      fit: BoxFit.cover,
                                      errorBuilder: (_, __, ___) => Container(
                                        color: AppPalette.softSand,
                                        child: const Icon(Icons.photo_outlined),
                                      ),
                                    )
                                  else
                                    Container(
                                      color: AppPalette.softSand,
                                      child: const Icon(Icons.movie_outlined),
                                    ),
                                  Positioned(
                                    top: 8,
                                    left: 8,
                                    child: Wrap(
                                      spacing: 4,
                                      runSpacing: 4,
                                      children: [
                                        _SmallTag(
                                          text: type == 'video' ? 'Video' : 'Photo',
                                          color: type == 'video'
                                              ? AppPalette.royalPlum
                                              : AppPalette.botanicalGreen,
                                        ),
                                        if (showInHero)
                                          const _SmallTag(
                                            text: 'Hero',
                                            color: AppPalette.goldAccent,
                                          ),
                                      ],
                                    ),
                                  ),
                                  Positioned(
                                    top: 4,
                                    right: 4,
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        IconButton.filled(
                                          style: IconButton.styleFrom(
                                            backgroundColor: Colors.black54,
                                            minimumSize: const Size(30, 30),
                                            padding: EdgeInsets.zero,
                                          ),
                                          tooltip: 'Edit Details',
                                          icon: const Icon(Icons.edit_outlined,
                                              color: Colors.white, size: 15),
                                          onPressed: () =>
                                              _openEditMediaSheet(doc.id, d),
                                        ),
                                        const SizedBox(width: 2),
                                        IconButton.filled(
                                          style: IconButton.styleFrom(
                                            backgroundColor: Colors.black54,
                                            minimumSize: const Size(30, 30),
                                            padding: EdgeInsets.zero,
                                          ),
                                          tooltip: 'Delete',
                                          icon: const Icon(Icons.delete_outline_rounded,
                                              color: Colors.white, size: 16),
                                          onPressed: () => _deleteMediaItem(
                                            doc.id,
                                            title,
                                            d['driveFileId']?.toString(),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(10),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    title,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 13,
                                    ),
                                  ),
                                  if (tag.isNotEmpty)
                                    Text(
                                      tag,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: AppPalette.mutedStone,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _AddGalleryMediaSheet extends StatefulWidget {
  const _AddGalleryMediaSheet({
    required this.hostUser,
  });

  final User hostUser;

  @override
  State<_AddGalleryMediaSheet> createState() => _AddGalleryMediaSheetState();
}

class _AddGalleryMediaSheetState extends State<_AddGalleryMediaSheet> {
  final _titleCtrl = TextEditingController();
  final _captionCtrl = TextEditingController();
  final _eventNameCtrl = TextEditingController();
  String _occasion = 'Kitty Party';
  bool _isVideo = false;
  bool _showInHero = false;
  File? _pickedFile;
  bool _busy = false;

  @override
  void dispose() {
    _titleCtrl.dispose();
    _captionCtrl.dispose();
    _eventNameCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickMedia(bool video) async {
    final picker = ImagePicker();
    final picked = video
        ? await picker.pickVideo(source: ImageSource.gallery)
        : await picker.pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (picked == null) return;
    setState(() {
      _pickedFile = File(picked.path);
      _isVideo = video;
      if (_titleCtrl.text.trim().isEmpty) {
        _titleCtrl.text = picked.name.split('.').first;
      }
    });
  }

  Future<void> _uploadAndSave() async {
    if (_pickedFile == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please choose a photo or video first.')),
      );
      return;
    }

    setState(() => _busy = true);
    try {
      // Upload photo/video directly to Google Drive, then save its Drive link in Firestore.
      final uploaded = await _uploadToGoogleDrive(
        file: _pickedFile!,
        folderCategory: 'gallery',
      );

      final String id = 'med-${DateTime.now().millisecondsSinceEpoch}';
      final String now = DateTime.now().toIso8601String();
      final String mediaType = _isVideo ? 'video' : 'photo';

      await FirebaseFirestore.instance.collection('media').doc(id).set({
        'id': id,
        'title': _titleCtrl.text.trim().isNotEmpty
            ? _titleCtrl.text.trim()
            : 'Krishna Events Moment',
        'caption': _captionCtrl.text.trim(),
        'type': mediaType,
        'occasionTag': _occasion,
        'eventName': _eventNameCtrl.text.trim().isNotEmpty ? _eventNameCtrl.text.trim() : null,
        'driveFileId': uploaded.fileId,
        'url': uploaded.proxyUrl,
        'embedUrl': uploaded.embedUrl,
        'thumbnailUrl': mediaType == 'photo' ? uploaded.proxyUrl : uploaded.thumbnailUrl,
        'showInHero': mediaType == 'photo' && _showInHero,
        'capturedDate': now.substring(0, 10),
        'uploadedBy': widget.hostUser.email ?? widget.hostUser.displayName ?? 'Host',
        'createdAt': now,
      });

      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Added to website gallery!')),
        );
      }
    } catch (e) {
      if (mounted) {
        final msg = e.toString().replaceFirst('Exception: ', '');
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Upload failed: $msg'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Add to Celebration Gallery',
                      style: GoogleFonts.fraunces(fontSize: 20, fontWeight: FontWeight.bold),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _busy ? null : () => _pickMedia(false),
                      icon: const Icon(Icons.photo_outlined),
                      label: const Text('Pick Photo'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _busy ? null : () => _pickMedia(true),
                      icon: const Icon(Icons.videocam_outlined),
                      label: const Text('Pick Video'),
                    ),
                  ),
                ],
              ),
              if (_pickedFile != null) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: AppPalette.champagneBlush,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppPalette.softSand),
                  ),
                  child: Text(
                    'Selected ${_isVideo ? 'video' : 'photo'}: ${_pickedFile!.path.split(Platform.pathSeparator).last}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                ),
              ],
              const SizedBox(height: 10),
              TextField(
                controller: _titleCtrl,
                decoration: const InputDecoration(labelText: 'Title *'),
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String>(
                value: _occasion,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Occasion'),
                items: kEventCategories
                    .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setState(() => _occasion = v);
                },
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _eventNameCtrl,
                decoration: const InputDecoration(labelText: 'Event Name (Optional)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _captionCtrl,
                maxLines: 2,
                decoration: const InputDecoration(labelText: 'Caption (Optional)'),
              ),
              if (!_isVideo) ...[
                const SizedBox(height: 8),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: AppPalette.royalPlum,
                  title: const Text(
                    'Show in Website Hero',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  subtitle: const Text(
                    'Include this photo in the homepage hero background slideshow',
                    style: TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                  ),
                  value: _showInHero,
                  onChanged: (v) => setState(() => _showInHero = v),
                ),
              ],
              const SizedBox(height: 14),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: AppPalette.royalPlum,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
                ),
                onPressed: _busy ? null : _uploadAndSave,
                child: _busy
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Text('Publish to Website Gallery',
                        style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _EditGalleryMediaSheet extends StatefulWidget {
  const _EditGalleryMediaSheet({
    required this.docId,
    required this.data,
    this.previewUrl,
  });

  final String docId;
  final Map<String, dynamic> data;
  final String? previewUrl;

  @override
  State<_EditGalleryMediaSheet> createState() => _EditGalleryMediaSheetState();
}

class _EditGalleryMediaSheetState extends State<_EditGalleryMediaSheet> {
  late final TextEditingController _titleCtrl;
  late final TextEditingController _eventNameCtrl;
  late final TextEditingController _captionCtrl;
  late String _occasion;
  late bool _showInHero;
  late bool _isPhoto;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _titleCtrl = TextEditingController(
      text: (widget.data['title'] ?? '').toString(),
    );
    _eventNameCtrl = TextEditingController(
      text: (widget.data['eventName'] ?? '').toString(),
    );
    _captionCtrl = TextEditingController(
      text: (widget.data['caption'] ?? '').toString(),
    );
    final rawOccasion = (widget.data['occasionTag'] ?? '').toString();
    _occasion = rawOccasion.isNotEmpty ? rawOccasion : kEventCategories.first;
    _isPhoto = (widget.data['type'] ?? 'photo').toString() == 'photo';
    _showInHero = _isPhoto && widget.data['showInHero'] == true;
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _eventNameCtrl.dispose();
    _captionCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final title = _titleCtrl.text.trim();
    if (title.isEmpty) {
      setState(() => _error = 'Please enter a title for this item.');
      return;
    }

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      await FirebaseFirestore.instance.collection('media').doc(widget.docId).update({
        'title': title,
        'occasionTag': _occasion,
        'eventName': _eventNameCtrl.text.trim().isNotEmpty
            ? _eventNameCtrl.text.trim()
            : null,
        'caption': _captionCtrl.text.trim(),
        'showInHero': _isPhoto && _showInHero,
        'updatedAt': DateTime.now().toIso8601String(),
      });

      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppPalette.botanicalGreen,
            content: Text('Gallery details updated!'),
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'Could not update details. Check connection and try again.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;
    final categoryItems = <String>[
      ...kEventCategories,
      if (!kEventCategories.contains(_occasion)) _occasion,
    ];

    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Edit Gallery ${_isPhoto ? 'Photo' : 'Video'}',
                      style: GoogleFonts.fraunces(fontSize: 20, fontWeight: FontWeight.bold),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
              if (widget.previewUrl != null) ...[
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: SizedBox(
                    height: 140,
                    child: Image.network(
                      widget.previewUrl!,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: AppPalette.softSand,
                        child: const Icon(Icons.photo_outlined),
                      ),
                    ),
                  ),
                ),
              ],
              if (_error != null) ...[
                const SizedBox(height: 8),
                Text(_error!, style: TextStyle(color: Colors.red.shade700, fontSize: 12)),
              ],
              const SizedBox(height: 12),
              TextField(
                controller: _titleCtrl,
                decoration: const InputDecoration(labelText: 'Title *'),
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String>(
                value: _occasion,
                isExpanded: true,
                decoration: const InputDecoration(labelText: 'Occasion'),
                items: categoryItems
                    .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setState(() => _occasion = v);
                },
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _eventNameCtrl,
                decoration: const InputDecoration(labelText: 'Event Name (Optional)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _captionCtrl,
                maxLines: 2,
                decoration: const InputDecoration(labelText: 'Caption (Optional)'),
              ),
              if (_isPhoto) ...[
                const SizedBox(height: 8),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: AppPalette.royalPlum,
                  title: const Text(
                    'Show in Website Hero',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                  ),
                  subtitle: const Text(
                    'Feature this photo in the homepage hero background slideshow',
                    style: TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                  ),
                  value: _showInHero,
                  onChanged: (v) => setState(() => _showInHero = v),
                ),
              ],
              const SizedBox(height: 14),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: AppPalette.royalPlum,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
                ),
                onPressed: _busy ? null : _save,
                child: _busy
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Text('Save Changes',
                        style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================================
// 8. SHARED MEDIA UPLOAD HELPER & RESPONSIVE WIDGETS
// ============================================================================

class _UploadedMediaResult {
  _UploadedMediaResult({
    required this.fileId,
    required this.proxyUrl,
    required this.embedUrl,
    required this.thumbnailUrl,
  });

  final String fileId;
  final String proxyUrl;
  final String embedUrl;
  final String thumbnailUrl;
}

String _inferMimeType(String filePath) {
  final ext = filePath.split('.').last.toLowerCase();
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'heic':
      return 'image/heic';
    case 'heif':
      return 'image/heif';
    case 'mp4':
      return 'video/mp4';
    case 'mov':
      return 'video/quicktime';
    case 'm4v':
      return 'video/x-m4v';
    case 'webm':
      return 'video/webm';
    case 'mkv':
      return 'video/x-matroska';
    case 'avi':
      return 'video/x-msvideo';
    case '3gp':
      return 'video/3gpp';
    default:
      return 'application/octet-stream';
  }
}

Future<String?> _getDriveAccessToken({bool interactive = true}) async {
  GoogleSignInAccount? account =
      kGoogleSignIn.currentUser ?? await kGoogleSignIn.signInSilently();
  if (account == null && interactive) {
    account = await kGoogleSignIn.signIn();
  }
  if (account == null) return null;

  final bool granted = await kGoogleSignIn.requestScopes([kDriveFileScope]);
  if (!granted) return null;

  final auth = await account.authentication;
  return auth.accessToken;
}

Future<void> _deleteFromGoogleDrive(String fileId) async {
  try {
    final accessToken = await _getDriveAccessToken(interactive: false);
    if (accessToken == null || accessToken.isEmpty) return;
    await http.delete(
      Uri.parse('https://www.googleapis.com/drive/v3/files/$fileId'),
      headers: {'Authorization': 'Bearer $accessToken'},
    );
  } catch (_) {
    // best-effort cleanup
  }
}

Future<String?> _findOrCreateDriveFolder({
  required String accessToken,
  required String folderName,
  String? parentId,
}) async {
  final escapedName = folderName.replaceAll("'", "\\'");
  final parentClause = parentId != null ? "'$parentId' in parents" : "'root' in parents";
  final q =
      "mimeType='application/vnd.google-apps.folder' and name='$escapedName' and $parentClause and trashed=false";

  final listUri = Uri.https('www.googleapis.com', '/drive/v3/files', {
    'q': q,
    'fields': 'files(id,name)',
    'pageSize': '1',
  });
  final listRes = await http.get(
    listUri,
    headers: {'Authorization': 'Bearer $accessToken'},
  );
  if (listRes.statusCode >= 200 && listRes.statusCode < 300) {
    final decoded = jsonDecode(listRes.body) as Map<String, dynamic>;
    final files = decoded['files'] as List<dynamic>? ?? [];
    if (files.isNotEmpty) {
      return (files.first as Map<String, dynamic>)['id']?.toString();
    }
  }

  final createUri = Uri.parse('https://www.googleapis.com/drive/v3/files?fields=id');
  final createRes = await http.post(
    createUri,
    headers: {
      'Authorization': 'Bearer $accessToken',
      'Content-Type': 'application/json',
    },
    body: jsonEncode({
      'name': folderName,
      'mimeType': 'application/vnd.google-apps.folder',
      if (parentId != null) 'parents': [parentId],
    }),
  );
  if (createRes.statusCode >= 200 && createRes.statusCode < 300) {
    final decoded = jsonDecode(createRes.body) as Map<String, dynamic>;
    return decoded['id']?.toString();
  }
  return null;
}

Future<_UploadedMediaResult> _uploadToGoogleDrive({
  required File file,
  required String folderCategory,
}) async {
  final mimeType = _inferMimeType(file.path);
  final accessToken = await _getDriveAccessToken(interactive: true);
  if (accessToken == null || accessToken.isEmpty) {
    throw Exception('Please sign in with Google and allow Drive access.');
  }

  final rootId = await _findOrCreateDriveFolder(
    accessToken: accessToken,
    folderName: 'Krishna Events',
  );
  final subFolderName = folderCategory == 'events' ? 'Events' : 'Gallery';
  final targetFolderId = rootId != null
      ? await _findOrCreateDriveFolder(
          accessToken: accessToken,
          folderName: subFolderName,
          parentId: rootId,
        )
      : null;

  final origName = file.path.split(Platform.pathSeparator).last;
  final safeName =
      '${DateTime.now().millisecondsSinceEpoch}-${origName.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_')}';
  final fileLength = await file.length();

  // Stream upload to Google Drive so photos & videos upload cleanly.
  final initUri = Uri.parse(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,webViewLink,webContentLink',
  );
  final initRes = await http.post(
    initUri,
    headers: {
      'Authorization': 'Bearer $accessToken',
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': mimeType,
      'X-Upload-Content-Length': '$fileLength',
    },
    body: jsonEncode({
      'name': safeName,
      if (targetFolderId != null) 'parents': [targetFolderId],
    }),
  );

  if (initRes.statusCode < 200 || initRes.statusCode >= 300) {
    throw Exception('Google Drive upload failed (${initRes.statusCode}): ${initRes.body}');
  }

  final uploadLocation = initRes.headers['location'];
  if (uploadLocation == null || uploadLocation.isEmpty) {
    throw Exception('Google Drive did not return an upload URL.');
  }

  final client = HttpClient();
  String uploadBody;
  int uploadStatus;
  try {
    final req = await client.putUrl(Uri.parse(uploadLocation));
    req.headers.set(HttpHeaders.contentTypeHeader, mimeType);
    req.headers.set(HttpHeaders.contentLengthHeader, '$fileLength');
    await req.addStream(file.openRead());
    final resp = await req.close();
    uploadStatus = resp.statusCode;
    uploadBody = await resp.transform(utf8.decoder).join();
  } finally {
    client.close();
  }

  if (uploadStatus < 200 || uploadStatus >= 300) {
    throw Exception('Google Drive upload failed ($uploadStatus): $uploadBody');
  }

  final created = jsonDecode(uploadBody) as Map<String, dynamic>;
  final fileId = (created['id'] ?? '').toString();
  if (fileId.isEmpty) {
    throw Exception('Google Drive did not return a file ID.');
  }

  // Make file viewable via link so website and guests can load it directly.
  try {
    await http.post(
      Uri.parse('https://www.googleapis.com/drive/v3/files/$fileId/permissions'),
      headers: {
        'Authorization': 'Bearer $accessToken',
        'Content-Type': 'application/json',
      },
      body: jsonEncode({'role': 'reader', 'type': 'anyone'}),
    );
  } catch (_) {}

  final bool isVideo = mimeType.startsWith('video/');
  return _UploadedMediaResult(
    fileId: fileId,
    proxyUrl: isVideo
        ? 'https://drive.google.com/file/d/$fileId/view'
        : 'https://drive.google.com/thumbnail?id=$fileId&sz=w1600',
    embedUrl: 'https://drive.google.com/file/d/$fileId/preview',
    thumbnailUrl: 'https://drive.google.com/thumbnail?id=$fileId&sz=w1200',
  );
}

String? _resolveDisplayUrl(String rawUrl) {
  if (rawUrl.isEmpty) return null;
  final driveMatch = RegExp(r'/file/d/([a-zA-Z0-9_-]+)').firstMatch(rawUrl) ??
      RegExp(r'[?&]id=([a-zA-Z0-9_-]+)').firstMatch(rawUrl) ??
      RegExp(r'/api/drive/file/([a-zA-Z0-9_-]+)').firstMatch(rawUrl);
  if (driveMatch != null) {
    final fileId = driveMatch.group(1);
    if (fileId != null && fileId.isNotEmpty) {
      return 'https://drive.google.com/thumbnail?id=$fileId&sz=w1600';
    }
  }
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
    return rawUrl;
  }
  return null;
}

class _EventSelectorBar extends StatelessWidget {
  const _EventSelectorBar({
    required this.selectedEventId,
    required this.onChanged,
    required this.label,
  });

  final String? selectedEventId;
  final ValueChanged<String?> onChanged;
  final String label;

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('events').snapshots(),
      builder: (context, snap) {
        final docs = snap.data?.docs ?? [];
        final validSelected =
            docs.any((d) => d.id == selectedEventId) ? selectedEventId : null;

        return DropdownButtonFormField<String?>(
          value: validSelected,
          isExpanded: true,
          decoration: InputDecoration(
            labelText: label,
            prefixIcon: const Icon(Icons.event_rounded, color: AppPalette.royalPlum),
          ),
          items: [
            const DropdownMenuItem<String?>(
              value: null,
              child: Text('All Events', overflow: TextOverflow.ellipsis),
            ),
            ...docs.map(
              (doc) => DropdownMenuItem<String?>(
                value: doc.id,
                child: Text(
                  '${doc.data()['title'] ?? 'Event'} (${doc.data()['date'] ?? ''})',
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
          ],
          onChanged: onChanged,
        );
      },
    );
  }
}

class _FilterChipBtn extends StatelessWidget {
  const _FilterChipBtn({
    required this.label,
    required this.active,
    required this.onTap,
    this.color = AppPalette.royalPlum,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: active ? color : AppPalette.champagneBlush,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: active ? color : AppPalette.softSand),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: active ? Colors.white : AppPalette.warmCharcoal,
          ),
        ),
      ),
    );
  }
}

class _StatPill extends StatelessWidget {
  const _StatPill({
    required this.title,
    required this.value,
    required this.color,
  });

  final String title;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
      decoration: BoxDecoration(
        color: AppPalette.champagneBlush,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppPalette.softSand),
      ),
      child: Column(
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: color),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 11, color: AppPalette.mutedStone),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
}

class _SmallTag extends StatelessWidget {
  const _SmallTag({required this.text, required this.color});
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.14),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}

String _formatArrivalTime(String? iso) {
  if (iso == null || iso.isEmpty) return '—';
  final parsed = DateTime.tryParse(iso)?.toLocal();
  if (parsed == null) return iso;
  return DateFormat('d MMM, h:mm a').format(parsed);
}

String _formatSubmissionDateTime(String? iso) {
  if (iso == null || iso.isEmpty) return '—';
  final parsed = DateTime.tryParse(iso)?.toLocal();
  if (parsed == null) return iso;
  return DateFormat('d MMM yyyy, h:mm a').format(parsed);
}

String _normalizeSiteUrl(String raw) {
  var cleaned = raw.trim().replaceAll(RegExp(r'\s+'), '').replaceAll(RegExp(r'/+$'), '');
  if (cleaned.isEmpty) return '';
  if (!cleaned.toLowerCase().startsWith('http://') &&
      !cleaned.toLowerCase().startsWith('https://')) {
    cleaned = 'https://$cleaned';
  }
  final uri = Uri.tryParse(cleaned);
  if (uri == null || uri.host.isEmpty) return '';
  return cleaned;
}

Future<String> _resolveAppSiteUrl(String preferredUrl) async {
  final preferred = _normalizeSiteUrl(preferredUrl);
  if (preferred.isNotEmpty) {
    return preferred;
  }
  try {
    final snap = await FirebaseFirestore.instance
        .collection('app_config')
        .doc('site')
        .get();
    return _normalizeSiteUrl((snap.data()?['siteUrl'] ?? '').toString());
  } catch (_) {
    return '';
  }
}

class _SiteApiResult {
  const _SiteApiResult({
    required this.ok,
    required this.statusCode,
    required this.data,
    required this.errorMessage,
  });

  final bool ok;
  final int statusCode;
  final Map<String, dynamic> data;
  final String errorMessage;
}

/// Calls a website JSON API with URL normalization, automatic transient retry,
/// and friendly error mapping so SocketException / TimeoutException never leak to UI.
Future<_SiteApiResult> _postSiteJsonApi({
  User? user,
  required String preferredSiteUrl,
  required String path,
  Map<String, dynamic>? body,
  Duration timeout = const Duration(seconds: 25),
}) async {
  final baseUrl = await _resolveAppSiteUrl(preferredSiteUrl);
  final uri = Uri.tryParse('$baseUrl$path');
  if (baseUrl.isEmpty || uri == null || uri.host.isEmpty) {
    return const _SiteApiResult(
      ok: false,
      statusCode: 0,
      data: {},
      errorMessage: 'Set a valid Website URL in App Settings to send emails.',
    );
  }

  String? idToken;
  try {
    idToken = await user?.getIdToken();
  } catch (_) {}

  final headers = <String, String>{
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    if (idToken != null && idToken.isNotEmpty) 'Authorization': 'Bearer $idToken',
  };
  final encodedBody = body != null ? jsonEncode(body) : null;

  for (int attempt = 0; attempt < 2; attempt++) {
    final client = http.Client();
    try {
      final res = await client
          .post(uri, headers: headers, body: encodedBody)
          .timeout(timeout);

      Map<String, dynamic> decoded = {};
      try {
        final parsed = jsonDecode(res.body);
        if (parsed is Map<String, dynamic>) {
          decoded = parsed;
        }
      } catch (_) {}

      if (res.statusCode >= 200 && res.statusCode < 300) {
        return _SiteApiResult(
          ok: true,
          statusCode: res.statusCode,
          data: decoded,
          errorMessage: '',
        );
      }

      final serverError = (decoded['error'] ?? '').toString().trim();
      return _SiteApiResult(
        ok: false,
        statusCode: res.statusCode,
        data: decoded,
        errorMessage: serverError.isNotEmpty
            ? serverError
            : 'Website server returned status ${res.statusCode}.',
      );
    } on TimeoutException {
      if (attempt == 0) {
        await Future<void>.delayed(const Duration(milliseconds: 600));
        continue;
      }
      return const _SiteApiResult(
        ok: false,
        statusCode: 0,
        data: {},
        errorMessage: 'Email request timed out. Please check your internet and try again.',
      );
    } on SocketException {
      if (attempt == 0) {
        await Future<void>.delayed(const Duration(milliseconds: 600));
        continue;
      }
      return const _SiteApiResult(
        ok: false,
        statusCode: 0,
        data: {},
        errorMessage:
            'Could not connect to website server. Check internet connection & Website URL in Settings.',
      );
    } on HandshakeException {
      return const _SiteApiResult(
        ok: false,
        statusCode: 0,
        data: {},
        errorMessage:
            'Secure SSL connection to website failed. Verify the https:// Website URL in Settings.',
      );
    } on http.ClientException {
      if (attempt == 0) {
        await Future<void>.delayed(const Duration(milliseconds: 600));
        continue;
      }
      return const _SiteApiResult(
        ok: false,
        statusCode: 0,
        data: {},
        errorMessage:
            'Network connection was interrupted while sending email. Please try again.',
      );
    } on FormatException {
      return const _SiteApiResult(
        ok: false,
        statusCode: 0,
        data: {},
        errorMessage: 'Website URL format is invalid. Check App Settings.',
      );
    } catch (_) {
      return const _SiteApiResult(
        ok: false,
        statusCode: 0,
        data: {},
        errorMessage: 'Unable to reach email service right now. Please try again.',
      );
    } finally {
      client.close();
    }
  }

  return const _SiteApiResult(
    ok: false,
    statusCode: 0,
    data: {},
    errorMessage: 'Could not reach website server.',
  );
}

Future<bool> _sendGuestArrivedEmail({
  required User hostUser,
  required String siteUrl,
  required String regId,
  required Map<String, dynamic> regData,
}) async {
  final payloadReg = <String, dynamic>{
    ...regData,
    'id': regId,
  };
  payloadReg.remove('candidateRef');

  final result = await _postSiteJsonApi(
    user: hostUser,
    preferredSiteUrl: siteUrl,
    path: '/api/notifications/guest-arrived',
    body: {
      'registrationId': regId,
      'registration': payloadReg,
    },
    timeout: const Duration(seconds: 20),
  );
  return result.ok;
}

// ============================================================================
// 9. USERS & ADMIN MANAGEMENT SCREEN (WHATSAPP, BULK MAIL & ADMIN ACCESS)
// ============================================================================

class UsersManagementScreen extends StatefulWidget {
  const UsersManagementScreen({
    super.key,
    required this.currentHost,
    required this.siteUrl,
  });

  final User currentHost;
  final String siteUrl;

  @override
  State<UsersManagementScreen> createState() => _UsersManagementScreenState();
}

class _UsersManagementScreenState extends State<UsersManagementScreen> {
  String _roleFilter = 'all'; // 'all' | 'admins' | 'members'
  String _search = '';
  bool _selectMode = false;
  final Set<String> _selectedUids = {};

  Future<void> _openWhatsApp(String rawPhone, String name) async {
    final digits = rawPhone.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('No WhatsApp/phone number saved for $name.')),
        );
      }
      return;
    }
    final normalized = digits.length == 10 ? '91$digits' : digits;
    final msg = Uri.encodeComponent('Namaste $name! Warm greetings from Krishna Events, Jabalpur.');
    final uri = Uri.parse('https://wa.me/$normalized?text=$msg');
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open WhatsApp on this device.')),
      );
    }
  }

  Future<void> _openBulkEmailDialog(
    List<QueryDocumentSnapshot<Map<String, dynamic>>> visibleDocs,
  ) async {
    final targetDocs = _selectedUids.isNotEmpty
        ? visibleDocs.where((d) => _selectedUids.contains(d.id)).toList()
        : visibleDocs;

    final recipients = targetDocs
        .map((d) => {
              'email': (d.data()['email'] ?? '').toString().trim(),
              'name': (d.data()['displayName'] ?? 'Member').toString().trim(),
            })
        .where((r) => r['email']!.isNotEmpty)
        .toList();

    if (recipients.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('No users with valid email addresses selected.')),
        );
      }
      return;
    }

    final subjectCtrl = TextEditingController();
    final messageCtrl = TextEditingController();
    bool sending = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppPalette.warmIvory,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final bottomInset = MediaQuery.viewInsetsOf(ctx).bottom;
          return Padding(
            padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Send Email (${recipients.length} ${recipients.length == 1 ? 'User' : 'Users'})',
                          style: GoogleFonts.fraunces(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        onPressed: () => Navigator.of(ctx).pop(),
                      ),
                    ],
                  ),
                  Text(
                    _selectedUids.isNotEmpty
                        ? 'Sending to selected users.'
                        : 'Sending to all currently visible users (${recipients.length}).',
                    style: const TextStyle(fontSize: 12, color: AppPalette.mutedStone),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: subjectCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Email Subject *',
                      hintText: 'e.g. You are invited to our Summer Kitty!',
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: messageCtrl,
                    maxLines: 5,
                    decoration: const InputDecoration(
                      labelText: 'Message *',
                      hintText: 'Write your announcement or invitation here...',
                    ),
                  ),
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppPalette.royalPlum,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(30),
                      ),
                    ),
                    onPressed: sending
                        ? null
                        : () async {
                            final subject = subjectCtrl.text.trim();
                            final msg = messageCtrl.text.trim();
                            if (subject.isEmpty || msg.isEmpty) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Please enter both subject and message.'),
                                ),
                              );
                              return;
                            }

                            final resolvedUrl = await _resolveAppSiteUrl(widget.siteUrl);
                            if (resolvedUrl.isEmpty) {
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content: Text(
                                      'Set Website URL in App Settings before sending emails.',
                                    ),
                                  ),
                                );
                              }
                              return;
                            }

                            setSheetState(() => sending = true);
                            final result = await _postSiteJsonApi(
                              user: widget.currentHost,
                              preferredSiteUrl: resolvedUrl,
                              path: '/api/notifications/bulk-email',
                              body: {
                                'recipients': recipients,
                                'subject': subject,
                                'message': msg,
                                'siteUrl': resolvedUrl,
                              },
                              timeout: const Duration(seconds: 60),
                            );

                            if (ctx.mounted) {
                              setSheetState(() => sending = false);
                            }

                            if (result.ok) {
                              if (ctx.mounted) Navigator.of(ctx).pop();
                              if (mounted) {
                                setState(() {
                                  _selectMode = false;
                                  _selectedUids.clear();
                                });
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    backgroundColor: AppPalette.botanicalGreen,
                                    content: Text(
                                      'Sent to ${result.data['sentCount'] ?? recipients.length} user(s)!',
                                    ),
                                  ),
                                );
                              }
                            } else if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(result.errorMessage)),
                              );
                            }
                          },
                    icon: sending
                        ? const SizedBox(
                            height: 16,
                            width: 16,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Icon(Icons.send_rounded, size: 18),
                    label: Text(
                      sending
                          ? 'Sending...'
                          : 'Send Email (${recipients.length})',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _toggleAdminStatus(
    String targetUid,
    String displayName,
    bool currentlyAdmin,
  ) async {
    if (targetUid == widget.currentHost.uid && currentlyAdmin) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('You cannot remove your own organizer access.')),
      );
      return;
    }

    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppPalette.warmIvory,
        title: Text(currentlyAdmin ? 'Remove Admin Access?' : 'Grant Admin Access?'),
        content: Text(
          currentlyAdmin
              ? 'Remove organizer access for $displayName? They will only be able to book events as a member.'
              : 'Allow $displayName to open this Host app, approve passes, scan tickets, and manage events?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor:
                  currentlyAdmin ? Colors.red.shade700 : AppPalette.botanicalGreen,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(currentlyAdmin ? 'Remove Access' : 'Make Admin'),
          ),
        ],
      ),
    );

    if (confirm != true) return;
    await FirebaseFirestore.instance.collection('users').doc(targetUid).update({
      'isAdmin': !currentlyAdmin,
      'role': !currentlyAdmin ? 'admin' : 'member',
      'updatedAt': DateTime.now().toIso8601String(),
    });
  }

  Future<void> _openCreateAdminSheet() async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppPalette.warmIvory,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (_) => const _CreateAdminUserSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('users').snapshots(),
      builder: (context, snap) {
        final allDocs = snap.data?.docs ?? [];
        final int adminCount =
            allDocs.where((d) => d.data()['isAdmin'] == true).length;
        final int memberCount = allDocs.length - adminCount;

        final visible = allDocs.where((doc) {
          final d = doc.data();
          final bool isAdmin = d['isAdmin'] == true;
          if (_roleFilter == 'admins' && !isAdmin) return false;
          if (_roleFilter == 'members' && isAdmin) return false;
          if (_search.isNotEmpty) {
            final hay =
                '${d['displayName']} ${d['email']} ${d['phone']} ${d['city']}'
                    .toLowerCase();
            if (!hay.contains(_search)) return false;
          }
          return true;
        }).toList()
          ..sort((a, b) {
            final aAdmin = a.data()['isAdmin'] == true ? 0 : 1;
            final bAdmin = b.data()['isAdmin'] == true ? 0 : 1;
            if (aAdmin != bAdmin) return aAdmin.compareTo(bAdmin);
            return (a.data()['displayName'] ?? '')
                .toString()
                .compareTo((b.data()['displayName'] ?? '').toString());
          });

        return Scaffold(
          appBar: AppBar(
            title: Text(
              _selectMode
                  ? '${_selectedUids.length} Selected'
                  : 'Users & Admins',
            ),
            actions: [
              if (visible.isNotEmpty)
                IconButton(
                  tooltip: _selectMode ? 'Cancel Selection' : 'Select Users',
                  icon: Icon(
                    _selectMode ? Icons.close_rounded : Icons.checklist_rounded,
                  ),
                  onPressed: () {
                    setState(() {
                      _selectMode = !_selectMode;
                      if (!_selectMode) _selectedUids.clear();
                    });
                  },
                ),
              if (visible.isNotEmpty)
                IconButton(
                  tooltip: _selectedUids.isNotEmpty
                      ? 'Email Selected (${_selectedUids.length})'
                      : 'Bulk Email Visible (${visible.length})',
                  icon: const Icon(Icons.mail_outline_rounded),
                  onPressed: () => _openBulkEmailDialog(visible),
                ),
            ],
          ),
          floatingActionButton: _selectMode
              ? FloatingActionButton.extended(
                  backgroundColor: AppPalette.royalPlum,
                  foregroundColor: Colors.white,
                  onPressed: () => _openBulkEmailDialog(visible),
                  icon: const Icon(Icons.send_rounded),
                  label: Text(
                    _selectedUids.isNotEmpty
                        ? 'Email (${_selectedUids.length})'
                        : 'Email All (${visible.length})',
                  ),
                )
              : FloatingActionButton.extended(
                  backgroundColor: AppPalette.royalPlum,
                  foregroundColor: Colors.white,
                  onPressed: _openCreateAdminSheet,
                  icon: const Icon(Icons.person_add_alt_1_rounded),
                  label: const Text('Add Admin'),
                ),
          body: SafeArea(
            top: false,
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextField(
                        onChanged: (v) => setState(() => _search = v.trim().toLowerCase()),
                        decoration: const InputDecoration(
                          prefixIcon: Icon(Icons.search_rounded),
                          hintText: 'Search by name, email, phone, or city...',
                        ),
                      ),
                      const SizedBox(height: 10),
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            _FilterChipBtn(
                              label: 'All Users',
                              active: _roleFilter == 'all',
                              onTap: () => setState(() => _roleFilter = 'all'),
                            ),
                            const SizedBox(width: 8),
                            _FilterChipBtn(
                              label: 'Admins',
                              active: _roleFilter == 'admins',
                              color: AppPalette.botanicalGreen,
                              onTap: () => setState(() => _roleFilter = 'admins'),
                            ),
                            const SizedBox(width: 8),
                            _FilterChipBtn(
                              label: 'Members',
                              active: _roleFilter == 'members',
                              onTap: () => setState(() => _roleFilter = 'members'),
                            ),
                            if (_selectMode && visible.isNotEmpty) ...[
                              const SizedBox(width: 8),
                              _FilterChipBtn(
                                label: _selectedUids.length == visible.length
                                    ? 'Unselect All'
                                    : 'Select All',
                                active: _selectedUids.length == visible.length,
                                color: AppPalette.warmCharcoal,
                                onTap: () {
                                  setState(() {
                                    if (_selectedUids.length == visible.length) {
                                      _selectedUids.clear();
                                    } else {
                                      _selectedUids.addAll(visible.map((d) => d.id));
                                    }
                                  });
                                },
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                if (!snap.hasData)
                  const Expanded(child: Center(child: CircularProgressIndicator()))
                else ...[
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                    child: Row(
                      children: [
                        Expanded(
                          child: _StatPill(
                            title: 'Admins',
                            value: '$adminCount',
                            color: AppPalette.botanicalGreen,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _StatPill(
                            title: 'Members',
                            value: '$memberCount',
                            color: AppPalette.royalPlum,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _StatPill(
                            title: 'Total',
                            value: '${allDocs.length}',
                            color: AppPalette.warmCharcoal,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: visible.isEmpty
                        ? const Center(
                            child: Text(
                              'No matching accounts found.',
                              style: TextStyle(color: AppPalette.mutedStone),
                            ),
                          )
                        : ListView.builder(
                            padding: const EdgeInsets.fromLTRB(16, 8, 16, 88),
                            itemCount: visible.length,
                            itemBuilder: (ctx, i) {
                              final doc = visible[i];
                              final d = doc.data();
                              final bool isAdmin = d['isAdmin'] == true;
                              final String name =
                                  (d['displayName'] ?? 'Member').toString();
                              final String email = (d['email'] ?? '').toString();
                              final String phone =
                                  (d['whatsappNumber'] ?? d['phone'] ?? '').toString();
                              final String city = (d['city'] ?? '').toString();
                              final bool isSelf = doc.id == widget.currentHost.uid;
                              final bool isSelected = _selectedUids.contains(doc.id);

                              return InkWell(
                                borderRadius: BorderRadius.circular(18),
                                onTap: _selectMode
                                    ? () {
                                        setState(() {
                                          if (isSelected) {
                                            _selectedUids.remove(doc.id);
                                          } else {
                                            _selectedUids.add(doc.id);
                                          }
                                        });
                                      }
                                    : null,
                                child: Container(
                                  margin: const EdgeInsets.only(bottom: 10),
                                  padding: const EdgeInsets.all(14),
                                  decoration: BoxDecoration(
                                    color: isSelected
                                        ? AppPalette.royalPlum.withOpacity(0.08)
                                        : AppPalette.champagneBlush,
                                    borderRadius: BorderRadius.circular(18),
                                    border: Border.all(
                                      color: isSelected
                                          ? AppPalette.royalPlum
                                          : isAdmin
                                              ? AppPalette.botanicalGreen.withOpacity(0.45)
                                              : AppPalette.softSand,
                                    ),
                                  ),
                                  child: Row(
                                    crossAxisAlignment: CrossAxisAlignment.center,
                                    children: [
                                      if (_selectMode)
                                        Checkbox(
                                          value: isSelected,
                                          activeColor: AppPalette.royalPlum,
                                          onChanged: (v) {
                                            setState(() {
                                              if (v == true) {
                                                _selectedUids.add(doc.id);
                                              } else {
                                                _selectedUids.remove(doc.id);
                                              }
                                            });
                                          },
                                        )
                                      else
                                        CircleAvatar(
                                          backgroundColor: isAdmin
                                              ? AppPalette.botanicalGreen
                                              : AppPalette.royalPlum.withOpacity(0.15),
                                          child: Text(
                                            name.isNotEmpty
                                                ? name.substring(0, 1).toUpperCase()
                                                : 'M',
                                            style: TextStyle(
                                              fontWeight: FontWeight.bold,
                                              color: isAdmin
                                                  ? Colors.white
                                                  : AppPalette.royalPlum,
                                            ),
                                          ),
                                        ),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Wrap(
                                              spacing: 6,
                                              runSpacing: 4,
                                              crossAxisAlignment:
                                                  WrapCrossAlignment.center,
                                              children: [
                                                Text(
                                                  isSelf ? '$name (You)' : name,
                                                  style: const TextStyle(
                                                    fontWeight: FontWeight.w700,
                                                    fontSize: 14,
                                                  ),
                                                ),
                                                _SmallTag(
                                                  text: isAdmin ? 'Admin' : 'Member',
                                                  color: isAdmin
                                                      ? AppPalette.botanicalGreen
                                                      : AppPalette.royalPlum,
                                                ),
                                              ],
                                            ),
                                            if (email.isNotEmpty)
                                              Text(
                                                email,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: const TextStyle(
                                                  fontSize: 12,
                                                  color: AppPalette.mutedStone,
                                                ),
                                              ),
                                            if (phone.isNotEmpty || city.isNotEmpty)
                                              Text(
                                                [phone, city]
                                                    .where((s) => s.isNotEmpty)
                                                    .join(' • '),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: const TextStyle(
                                                  fontSize: 11,
                                                  color: AppPalette.mutedStone,
                                                ),
                                              ),
                                          ],
                                        ),
                                      ),
                                      if (!_selectMode) ...[
                                        if (phone.isNotEmpty)
                                          IconButton(
                                            tooltip: 'WhatsApp $name',
                                            onPressed: () => _openWhatsApp(phone, name),
                                            icon: const Icon(
                                              Icons.chat_rounded,
                                              color: Color(0xFF25D366),
                                              size: 22,
                                            ),
                                          ),
                                        Switch(
                                          value: isAdmin,
                                          activeColor: AppPalette.botanicalGreen,
                                          onChanged: (_) =>
                                              _toggleAdminStatus(doc.id, name, isAdmin),
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}

class _CreateAdminUserSheet extends StatefulWidget {
  const _CreateAdminUserSheet();

  @override
  State<_CreateAdminUserSheet> createState() => _CreateAdminUserSheetState();
}

class _CreateAdminUserSheetState extends State<_CreateAdminUserSheet> {
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _cityCtrl = TextEditingController(text: 'Jabalpur');
  bool _createLoginAccount = true;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _phoneCtrl.dispose();
    _cityCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;

    if (name.isEmpty || email.isEmpty) {
      setState(() => _error = 'Please enter full name and email address.');
      return;
    }
    if (_createLoginAccount && password.length < 6) {
      setState(() => _error = 'Please choose a password with at least 6 characters.');
      return;
    }

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      final db = FirebaseFirestore.instance;
      final existingQuery =
          await db.collection('users').where('email', isEqualTo: email).limit(1).get();

      if (existingQuery.docs.isNotEmpty) {
        final doc = existingQuery.docs.first;
        await db.collection('users').doc(doc.id).update({
          'isAdmin': true,
          'role': 'admin',
          if (name.isNotEmpty) 'displayName': name,
          if (_phoneCtrl.text.trim().isNotEmpty) 'phone': _phoneCtrl.text.trim(),
          if (_cityCtrl.text.trim().isNotEmpty) 'city': _cityCtrl.text.trim(),
          'updatedAt': DateTime.now().toIso8601String(),
        });
      } else if (_createLoginAccount) {
        // Use a temporary secondary app instance so the current organizer stays signed in.
        final tempAppName = 'HostCreator_${DateTime.now().millisecondsSinceEpoch}';
        final secondaryApp = await Firebase.initializeApp(
          name: tempAppName,
          options: Firebase.app().options,
        );
        try {
          final cred = await FirebaseAuth.instanceFor(app: secondaryApp)
              .createUserWithEmailAndPassword(email: email, password: password);
          await cred.user?.updateDisplayName(name);
          final uid = cred.user!.uid;
          final now = DateTime.now().toIso8601String();
          await db.collection('users').doc(uid).set({
            'uid': uid,
            'email': email,
            'displayName': name,
            'photoURL': '',
            'phone': _phoneCtrl.text.trim(),
            'whatsappNumber': _phoneCtrl.text.trim(),
            'city': _cityCtrl.text.trim(),
            'profileCompleted': true,
            'isAdmin': true,
            'role': 'admin',
            'createdAt': now,
            'updatedAt': now,
          }, SetOptions(merge: true));

          final siteUrl = await _resolveAppSiteUrl('');
          if (siteUrl.isNotEmpty) {
            unawaited(
              _postSiteJsonApi(
                user: FirebaseAuth.instance.currentUser,
                preferredSiteUrl: siteUrl,
                path: '/api/notifications/user-registered',
                body: {
                  'uid': uid,
                  'email': email,
                  'displayName': name,
                  'siteUrl': siteUrl,
                  'isNewUser': true,
                },
                timeout: const Duration(seconds: 20),
              ),
            );
          }
        } finally {
          await secondaryApp.delete();
        }
      } else {
        setState(() {
          _error = 'This email has not signed in yet. Enable "Create Login Password" below to create their admin login right now.';
          _busy = false;
        });
        return;
      }

      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('$name now has Admin access!')),
        );
      }
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'Could not add this admin account. Check details and retry.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Add New Admin',
                      style: GoogleFonts.fraunces(fontSize: 20, fontWeight: FontWeight.bold),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
              const Text(
                'Grant organizer access to an existing member by email, or create a brand-new login for another team member.',
                style: TextStyle(fontSize: 12, color: AppPalette.mutedStone),
              ),
              if (_error != null) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.red.shade50,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.red.shade200),
                  ),
                  child: Text(
                    _error!,
                    style: TextStyle(fontSize: 12, color: Colors.red.shade800),
                  ),
                ),
              ],
              const SizedBox(height: 12),
              TextField(
                controller: _nameCtrl,
                decoration: const InputDecoration(labelText: 'Full Name *'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email Address *'),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(labelText: 'Mobile Number'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _cityCtrl,
                      decoration: const InputDecoration(labelText: 'City'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              SwitchListTile(
                value: _createLoginAccount,
                activeColor: AppPalette.botanicalGreen,
                contentPadding: EdgeInsets.zero,
                title: const Text(
                  'Create Login Password',
                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                ),
                subtitle: const Text(
                  'Turn off if they already signed in with Google',
                  style: TextStyle(fontSize: 11, color: AppPalette.mutedStone),
                ),
                onChanged: (v) => setState(() => _createLoginAccount = v),
              ),
              if (_createLoginAccount) ...[
                TextField(
                  controller: _passwordCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Password (min 6 chars) *'),
                ),
                const SizedBox(height: 12),
              ],
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: AppPalette.royalPlum,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
                ),
                onPressed: _busy ? null : _submit,
                child: _busy
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Text('Save & Grant Admin Access',
                        style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

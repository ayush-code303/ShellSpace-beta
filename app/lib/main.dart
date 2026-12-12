import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:shellspace/theme/shellspace_theme.dart';
import 'package:shellspace/state/app_state.dart';
import 'package:shellspace/services/platform_bridge.dart';
import 'package:shellspace/screens/welcome_screen.dart';
import 'package:shellspace/screens/home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  ShellSpacePlatform.init();

  runApp(
    ChangeNotifierProvider(
      create: (_) => AppState(),
      child: const ShellSpaceApp(),
    ),
  );
}

class ShellSpaceApp extends StatefulWidget {
  const ShellSpaceApp({super.key});

  @override
  State<ShellSpaceApp> createState() => _ShellSpaceAppState();
}

class _ShellSpaceAppState extends State<ShellSpaceApp> {
  @override
  void initState() {
    super.initState();
    SystemChrome.setEnabledSystemUIMode(
      SystemUiMode.manual,
      overlays: SystemUiOverlay.values,
    );
    // Initialize platform bridge and load state
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<AppState>().initialize();
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final isDark = state.isDarkMode;

    final overlayStyle = SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: isDark ? Brightness.light : Brightness.dark,
      statusBarBrightness: isDark ? Brightness.dark : Brightness.light,
      systemNavigationBarColor: Colors.transparent,
      systemNavigationBarIconBrightness: isDark ? Brightness.light : Brightness.dark,
    );

    SystemChrome.setSystemUIOverlayStyle(overlayStyle);

    return MaterialApp(
      title: 'ShellSpace',
      debugShowCheckedModeBanner: false,
      theme: ShellSpaceTheme.lightThemeData,
      darkTheme: ShellSpaceTheme.darkThemeData,
      themeMode: state.themeMode,
      builder: (context, child) {
        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: overlayStyle,
          child: child ?? const SizedBox.shrink(),
        );
      },
      home: state.isSetupComplete ? const HomeScreen() : const WelcomeScreen(),
    );
  }
}

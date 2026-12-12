import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:shellspace/theme/shellspace_theme.dart';
import 'package:shellspace/widgets/package_operation_card.dart';
import 'package:shellspace/widgets/update_sheet.dart';
import 'package:shellspace/screens/storage_screen.dart';
import 'package:shellspace/state/app_state.dart';
import 'package:shellspace/services/platform_bridge.dart';
import 'package:shellspace/screens/setup/de_install_screen.dart';
import 'package:shellspace/screens/apps/app_catalog_screen.dart';
import 'package:shellspace/screens/desktop_tools_screen.dart';

/// Home dashboard — shown after setup is complete.
/// Central hub for launching the desktop, terminal, and managing the environment.
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final isDark = state.isDarkMode;

    promptForUpdateIfAvailable(context, state);

    final overlayStyle = SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: isDark ? Brightness.light : Brightness.dark,
      statusBarBrightness: isDark ? Brightness.dark : Brightness.light,
      systemNavigationBarColor: Colors.transparent,
      systemNavigationBarIconBrightness: isDark ? Brightness.light : Brightness.dark,
    );

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: overlayStyle,
      child: Scaffold(
        body: Container(
        decoration: BoxDecoration(
          gradient: ShellSpaceTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 18, 18, 0),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(13),
                        ),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(13),
                          child: Image.asset(
                            'assets/icons/logo.png',
                            fit: BoxFit.cover,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('ShellSpace', style: ShellSpaceTheme.headingMd),
                          Text(
                            state.isRunning
                                ? 'Desktop Environment is running'
                                : 'Desktop Environment',
                            style: ShellSpaceTheme.bodySm.copyWith(
                              color: state.isRunning
                                  ? ShellSpaceTheme.accent
                                  : ShellSpaceTheme.textMuted,
                            ),
                          ),
                        ],
                      ),
                      const Spacer(),
                      Container(
                        decoration: BoxDecoration(
                          color: ShellSpaceTheme.surfaceLight,
                          shape: BoxShape.circle,
                        ),
                        child: IconButton(
                          onPressed: () => state.toggleThemeMode(),
                          tooltip: state.isDarkMode
                              ? 'Switch to Light Theme'
                              : 'Switch to Dark Theme',
                          icon: Icon(
                            state.isDarkMode
                                ? Icons.light_mode_outlined
                                : Icons.dark_mode_outlined,
                            color: ShellSpaceTheme.textSecondary,
                            size: 21,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        decoration: BoxDecoration(
                          color: ShellSpaceTheme.surfaceLight,
                          shape: BoxShape.circle,
                        ),
                        child: IconButton(
                          onPressed: () => _showSettings(context),
                          icon: Icon(
                            Icons.settings_outlined,
                            color: ShellSpaceTheme.textSecondary,
                            size: 21,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // ── Status Card ──
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
                  child: _buildStatusCard(state)
                      .animate()
                      .fadeIn(duration: 500.ms)
                      .slideY(begin: 0.05, duration: 500.ms),
                ),
              ),

              // ── Running / finished App Store install, pinned ──
              SliverToBoxAdapter(
                child: PackageOperationCard(
                  showResult: true,
                  margin: const EdgeInsets.fromLTRB(24, 14, 24, 0),
                  onTap: () {
                    context.read<AppState>().dismissPackageResult();
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const AppCatalogScreen()),
                    );
                  },
                ),
              ),

              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 20, 24, 0),
                  child: Text(
                    'Workspace',
                    style: ShellSpaceTheme.headingMd,
                  ).animate().fadeIn(delay: 200.ms, duration: 400.ms),
                ),
              ),

              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 12, 24, 0),
                  child: Column(
                    children:
                        [
                              // Installation is only actionable when setup is missing.
                              // Do not show an "Installed" card that can reinstall the DE.
                              if (!state.isDEInstalled) ...[
                                _ActionCard(
                                  icon: Icons.download_rounded,
                                  title: 'Install Desktop Environment',
                                  subtitle: 'Prepare your desktop workspace',
                                  color: ShellSpaceTheme.secondary,
                                  onTap: () {
                                    Navigator.of(context).push(
                                      MaterialPageRoute(
                                        builder: (_) => const DEInstallScreen(),
                                      ),
                                    );
                                  },
                                ),
                                const SizedBox(height: 10),
                              ],

                              // ── Launch Desktop / Reconnect ──
                              if (state.isRunning)
                                Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: _ActionCard(
                                    icon: Icons.fullscreen_rounded,
                                    title: 'Return to Desktop',
                                    subtitle:
                                        'Your session is waiting in the background',
                                    color: ShellSpaceTheme.primary,
                                    gradient: ShellSpaceTheme.primaryGradient,
                                    onTap: () {
                                      state.launchDesktopActivity();
                                    },
                                  ),
                                ),

                              _ActionCard(
                                icon: state.isRunning
                                    ? Icons.stop_circle_rounded
                                    : Icons.desktop_mac_rounded,
                                title: state.isRunning
                                    ? 'Stop Server'
                                    : 'Launch Desktop',
                                subtitle: state.isRunning
                                    ? 'Shutdown Linux environment'
                                    : 'Open your Desktop Environment',
                                color: state.isRunning
                                    ? ShellSpaceTheme.error
                                    : ShellSpaceTheme.primary,
                                gradient: state.isRunning
                                    ? null
                                    : ShellSpaceTheme.primaryGradient,
                                onTap: () async {
                                  if (state.isRunning) {
                                    state.stopLinux();
                                  } else {
                                    if (!state.isDEInstalled) {
                                      ScaffoldMessenger.of(
                                        context,
                                      ).showSnackBar(
                                        const SnackBar(
                                          content: Text(
                                            'Desktop Environment is not installed. Complete setup first.',
                                          ),
                                          backgroundColor: ShellSpaceTheme.error,
                                        ),
                                      );
                                      return;
                                    }
                                    await state.startLinux(mode: 'x11');
                                  }
                                },
                              ),

                              const SizedBox(height: 10),

                              // ── Terminal ──
                              _ActionCard(
                                icon: Icons.terminal_rounded,
                                title: 'Terminal',
                                subtitle: 'Open the Linux command line',
                                color: ShellSpaceTheme.secondary,
                                onTap: () {
                                  state.useNativeTerminal();
                                  _showTerminal(context, state);
                                },
                              ),

                              if (!state.hasRoot &&
                                  state.optionalApps['proot_debian'] ==
                                      true) ...[
                                const SizedBox(height: 10),
                                _ActionCard(
                                  icon: Icons.inventory_2_rounded,
                                  title: 'Debian shell',
                                  subtitle:
                                      'Open the optional minimal PRoot compatibility environment',
                                  color: const Color(0xFFD70A53),
                                  onTap: () =>
                                      _showDebianTerminal(context, state),
                                ),
                              ],

                              const SizedBox(height: 10),

                              _ActionCard(
                                icon: Icons.apps_rounded,
                                title: 'Add applications',
                                subtitle: 'Expand your Linux workspace',
                                color: ShellSpaceTheme.primaryLight,
                                onTap: () {
                                  Navigator.of(context).push(
                                    MaterialPageRoute(
                                      builder: (_) => const AppCatalogScreen(),
                                    ),
                                  );
                                },
                              ),

                              const SizedBox(height: 10),

                              _ActionCard(
                                icon: Icons.search_rounded,
                                title: 'Quick Launch',
                                subtitle: 'Search Linux apps, Android apps & tools',
                                color: ShellSpaceTheme.accent,
                                onTap: () => _showQuickLaunch(context),
                              ),

                              const SizedBox(height: 10),
                            ]
                            .animate(interval: 80.ms)
                            .fadeIn(delay: 300.ms, duration: 400.ms)
                            .slideY(begin: 0.05, duration: 400.ms),
                  ),
                ),
              ),

              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
                  child: Text(
                    'Device',
                    style: ShellSpaceTheme.headingMd,
                  ).animate().fadeIn(delay: 500.ms, duration: 400.ms),
                ),
              ),

              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 12, 24, 32),
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: ShellSpaceTheme.cardBg,
                      borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusMd),
                      border: Border.all(color: ShellSpaceTheme.surfaceBorder),
                    ),
                    child: Column(
                      children: [
                        _infoRow('Workspace', 'Desktop Environment'),
                        _divider(),
                        _infoRow(
                          'Renderer',
                          state.deviceInfo['graphicsMode']?.toString() ??
                              'Automatic',
                        ),
                        _divider(),
                        _infoRow(
                          'Device',
                          () {
                            final name =
                                '${state.deviceInfo['brand'] ?? ''} ${state.deviceInfo['model'] ?? ''}'
                                    .trim();
                            return name.isEmpty ? '—' : name;
                          }(),
                        ),
                        _divider(),
                        _infoRow(
                          'Storage available',
                          '${state.deviceInfo['availableStorageMB'] ?? '—'} MB',
                        ),
                      ],
                    ),
                  ).animate().fadeIn(delay: 600.ms, duration: 400.ms),
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

  // ── Status Card ──

  Widget _buildStatusCard(AppState state) {
    final isDark = ShellSpaceTheme.isDark;

    final activeGradient = isDark
        ? const LinearGradient(
            colors: [Color(0xFF112B1A), Color(0xFF17231B)],
          )
        : const LinearGradient(
            colors: [Color(0xFFECFDF5), Color(0xFFE6F4EA)],
          );

    final activeBorderColor = isDark
        ? ShellSpaceTheme.accent.withValues(alpha: 0.3)
        : const Color(0xFFA7F3D0);

    final activeTitleColor = isDark
        ? ShellSpaceTheme.accent
        : const Color(0xFF047857);

    final activeSubtitleColor = isDark
        ? const Color(0xFFA7F3D0)
        : const Color(0xFF065F46);

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: state.isRunning ? activeGradient : ShellSpaceTheme.cardGradient,
        borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusLg),
        border: Border.all(
          color: state.isRunning ? activeBorderColor : ShellSpaceTheme.surfaceBorder,
        ),
      ),
      child: Row(
        children: [
          // Status indicator
          Container(
            width: 12,
            height: 12,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: state.isRunning
                  ? (isDark ? ShellSpaceTheme.accent : const Color(0xFF10B981))
                  : ShellSpaceTheme.textDim,
              boxShadow: state.isRunning
                  ? [
                      BoxShadow(
                        color: ShellSpaceTheme.accent.withValues(alpha: 0.4),
                        blurRadius: 10,
                      ),
                    ]
                  : [],
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  state.isRunning ? 'Desktop active' : 'Ready when you are',
                  style: ShellSpaceTheme.headingSm.copyWith(
                    color: state.isRunning
                        ? activeTitleColor
                        : ShellSpaceTheme.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  state.isRunning
                      ? 'Desktop Environment · ${_distroLabel(state.installedDistro)}'
                      : 'Launch Desktop Environment to begin',
                  style: ShellSpaceTheme.bodySm.copyWith(
                    color: state.isRunning
                        ? activeSubtitleColor
                        : ShellSpaceTheme.textMuted,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── Helpers ──

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Text(label, style: ShellSpaceTheme.bodySm),
          const Spacer(),
          Text(
            value,
            style: ShellSpaceTheme.monoSm.copyWith(color: ShellSpaceTheme.textSecondary),
          ),
        ],
      ),
    );
  }

  Widget _divider() {
    return Divider(
      height: 1,
      color: ShellSpaceTheme.surfaceBorder.withValues(alpha: 0.5),
    );
  }

  String _distroLabel(String distro) {
    switch (distro) {
      case 'ubuntu-chroot':
        return 'Ubuntu 24.04 (chroot)';
      case 'ubuntu':
        return 'Ubuntu 24.04';
      case 'alpine':
        return 'Alpine Linux 3.20';
      case 'kali':
        return 'Kali Linux';
      case 'termux-native':
        return 'Termux Native';
      default:
        return distro;
    }
  }

  // ── Dialogs ──

  void _showSettings(BuildContext pageContext) {
    final systemStatusFuture = Future.wait([
      ShellSpacePlatform.isDefaultLauncher(),
      ShellSpacePlatform.isBatteryOptimized(),
    ]);
    showModalBottomSheet(
      context: pageContext,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) => Consumer<AppState>(
        builder: (context, state, _) {
          return Container(
            decoration: BoxDecoration(
              color: ShellSpaceTheme.surface,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(ShellSpaceTheme.radiusXl),
              ),
              border: Border(
                top: BorderSide(color: ShellSpaceTheme.surfaceBorder),
              ),
            ),
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(sheetContext).size.height * 0.88,
            ),
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(
                20,
                10,
                20,
                24 + MediaQuery.of(sheetContext).padding.bottom,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 38,
                      height: 5,
                      decoration: BoxDecoration(
                        color: ShellSpaceTheme.surfaceBorder,
                        borderRadius: BorderRadius.circular(3),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Text('Settings', style: ShellSpaceTheme.headingLg),
                  const SizedBox(height: 22),

                  _SettingsSectionLabel('Appearance'),
                  Row(
                    children: [
                      Expanded(
                        child: _ThemeOption(
                          label: 'Dark',
                          icon: Icons.dark_mode_rounded,
                          preview: const [Color(0xFF000000), Color(0xFF1C1C1E)],
                          selected: state.themeMode == ThemeMode.dark,
                          onTap: () => state.setThemeMode(ThemeMode.dark),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _ThemeOption(
                          label: 'Light',
                          icon: Icons.light_mode_rounded,
                          preview: const [Color(0xFFF2F2F7), Color(0xFFFFFFFF)],
                          selected: state.themeMode == ThemeMode.light,
                          onTap: () => state.setThemeMode(ThemeMode.light),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _ThemeOption(
                          label: 'System',
                          icon: Icons.brightness_auto_rounded,
                          preview: const [Color(0xFF000000), Color(0xFFF2F2F7)],
                          selected: state.themeMode == ThemeMode.system,
                          onTap: () => state.setThemeMode(ThemeMode.system),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 26),

                  _SettingsSectionLabel('Desktop'),
                  _SettingsGroup(
                    children: [
                      _SettingsRow(
                        icon: Icons.bolt_rounded,
                        color: ShellSpaceTheme.primary,
                        title: 'Open automatically',
                        subtitle: 'Start the desktop on launch',
                        trailing: Switch.adaptive(
                          value: state.autoStartDesktop,
                          activeThumbColor: Colors.white,
                          activeTrackColor: ShellSpaceTheme.accent,
                          inactiveThumbColor: Colors.white,
                          inactiveTrackColor: ShellSpaceTheme.surfaceBorder,
                          trackOutlineColor:
                              const WidgetStatePropertyAll(Colors.transparent),
                          onChanged: state.setAutoStartDesktop,
                        ),
                        onTap: () =>
                            state.setAutoStartDesktop(!state.autoStartDesktop),
                      ),
                      _SettingsRow(
                        icon: Icons.aspect_ratio_rounded,
                        color: ShellSpaceTheme.secondary,
                        title: 'Display resolution & scale',
                        subtitle: state.displayPresetLabel,
                        onTap: () => _showDisplayPresetPicker(sheetContext, state),
                      ),
                      _SettingsRow(
                        icon: Icons.auto_awesome_rounded,
                        color: ShellSpaceTheme.accent,
                        title: 'Desktop Tools',
                        subtitle: 'Dock apps and desktop backups',
                        onTap: () {
                          Navigator.pop(sheetContext);
                          Navigator.of(pageContext).push(
                            MaterialPageRoute(
                              builder: (_) => const DesktopToolsScreen(),
                            ),
                          );
                        },
                      ),
                    ],
                  ),
                  const SizedBox(height: 26),

                  _SettingsSectionLabel('System'),
                  FutureBuilder<List<bool>>(
                    future: systemStatusFuture,
                    builder: (_, snapshot) {
                      final isLauncher = snapshot.data?[0] == true;
                      // Unknown until loaded; only show "Allowed" once Android confirms it.
                      final batteryUnrestricted = snapshot.data?[1] == false;
                      return _SettingsGroup(
                        children: [
                          _SettingsRow(
                            icon: Icons.system_update_rounded,
                            color: ShellSpaceTheme.primary,
                            title: 'App version',
                            subtitle: state.isCheckingUpdate
                                ? 'Checking for updates…'
                                : state.availableUpdate != null
                                    ? 'v${state.availableUpdate!.version} available'
                                    : state.updateErrorCode == 'network'
                                        ? 'v${state.appVersion} · Could not check'
                                        : 'v${state.appVersion} · Tap to check for updates',
                            trailing: state.availableUpdate != null
                                ? const _StatusPill(
                                    label: 'Update',
                                    color: ShellSpaceTheme.primary,
                                    icon: Icons.arrow_circle_down_rounded,
                                  )
                                : null,
                            onTap: () async {
                              if (state.availableUpdate == null) {
                                await state.checkForUpdate(manual: true);
                              }
                              if (state.availableUpdate != null && sheetContext.mounted) {
                                Navigator.pop(sheetContext);
                                if (pageContext.mounted) showUpdateSheet(pageContext);
                              }
                            },
                          ),
                          _SettingsRow(
                            icon: Icons.pie_chart_rounded,
                            color: const Color(0xFFBF5AF2),
                            title: 'Storage',
                            subtitle: 'Space used by Linux and clean-up',
                            onTap: () {
                              Navigator.pop(sheetContext);
                              Navigator.of(pageContext).push(
                                MaterialPageRoute(builder: (_) => const StorageScreen()),
                              );
                            },
                          ),
                          if (batteryUnrestricted)
                            _SettingsRow(
                              icon: Icons.battery_charging_full_rounded,
                              color: ShellSpaceTheme.accent,
                              title: 'Battery optimization',
                              subtitle: 'Unrestricted in background',
                              trailing: _StatusPill(label: 'Allowed'),
                            )
                          else
                            _SettingsRow(
                              icon: Icons.battery_charging_full_rounded,
                              color: ShellSpaceTheme.warning,
                              title: 'Battery optimization',
                              subtitle: 'Keep the session alive in background',
                              onTap: () {
                                ShellSpacePlatform.requestBatteryOptimization();
                                Navigator.pop(sheetContext);
                              },
                            ),
                          if (isLauncher)
                            _SettingsRow(
                              icon: Icons.home_rounded,
                              color: ShellSpaceTheme.error,
                              title: 'Stop using as Home app',
                              subtitle: 'Choose another launcher',
                              onTap: () {
                                Navigator.pop(sheetContext);
                                _confirmUnsetLauncher(pageContext);
                              },
                            )
                          else
                            _SettingsRow(
                              icon: Icons.home_rounded,
                              color: ShellSpaceTheme.secondary,
                              title: 'Set as Home app',
                              subtitle: 'Open Linux when the phone starts',
                              onTap: () {
                                Navigator.pop(sheetContext);
                                ShellSpacePlatform.requestDefaultLauncher();
                              },
                            ),
                          _SettingsRow(
                            icon: Icons.gavel_rounded,
                            color: ShellSpaceTheme.textMuted,
                            title: 'Legal & open-source notices',
                            subtitle: 'GPL-3.0 and third-party licenses',
                            onTap: () {
                              Navigator.pop(sheetContext);
                              showLicensePage(
                                context: pageContext,
                                applicationName: 'ShellSpace',
                                applicationVersion: state.appVersion,
                                applicationLegalese:
                                    'Copyright (C) 2026 orailnoor and ShellSpace contributors.\n'
                                    'Licensed under GNU GPL v3.0 only.\n'
                                    'Incorporates modified Termux:X11 components.\n'
                                    'Not affiliated with Termux, Termux:X11, TUR, Canonical, or Ubuntu.',
                              );
                            },
                          ),
                        ],
                      );
                    },
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  void _showQuickLaunch(BuildContext context) {
    final controller = TextEditingController();
    var query = '';
    Future<List<Map<String, dynamic>>> resultsFuture =
        ShellSpacePlatform.searchDesktopItems('');

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) => StatefulBuilder(
        builder: (sheetContext, setSheetState) {
          return Container(
            height: MediaQuery.of(sheetContext).size.height * 0.78,
            decoration: BoxDecoration(
              color: ShellSpaceTheme.surface,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(ShellSpaceTheme.radiusXl),
              ),
              border: Border.all(color: ShellSpaceTheme.surfaceBorder),
            ),
            child: Column(
              children: [
                const SizedBox(height: 12),
                Container(
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(
                    color: ShellSpaceTheme.textDim,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
                  child: TextField(
                    controller: controller,
                    autofocus: true,
                    style: ShellSpaceTheme.bodyMd.copyWith(
                      color: ShellSpaceTheme.textPrimary,
                    ),
                    decoration: InputDecoration(
                      hintText: 'Search apps, folders, settings...',
                      hintStyle: ShellSpaceTheme.bodyMd.copyWith(
                        color: ShellSpaceTheme.textMuted,
                      ),
                      prefixIcon: Icon(
                        Icons.search_rounded,
                        color: ShellSpaceTheme.textMuted,
                      ),
                      filled: true,
                      fillColor: ShellSpaceTheme.cardBg,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(
                          ShellSpaceTheme.radiusMd,
                        ),
                        borderSide: BorderSide(
                          color: ShellSpaceTheme.surfaceBorder,
                        ),
                      ),
                    ),
                    onChanged: (value) {
                      query = value.trim();
                      setSheetState(() {
                        resultsFuture = ShellSpacePlatform.searchDesktopItems(
                          query,
                        );
                      });
                    },
                  ),
                ),
                Expanded(
                  child: FutureBuilder<List<Map<String, dynamic>>>(
                    future: resultsFuture,
                    builder: (context, snapshot) {
                      if (snapshot.connectionState == ConnectionState.waiting) {
                        return const Center(child: CircularProgressIndicator());
                      }
                      if (snapshot.hasError) {
                        return Center(
                          child: Text(
                            'Could not search items: ${snapshot.error}',
                            style: ShellSpaceTheme.bodySm,
                          ),
                        );
                      }
                      final items = snapshot.data ?? const [];
                      if (items.isEmpty) {
                        return Center(
                          child: Text(
                            'No matching apps or shortcuts',
                            style: ShellSpaceTheme.bodySm,
                          ),
                        );
                      }
                      return ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                        itemCount: items.length,
                        separatorBuilder: (_, _) =>
                            const Divider(height: 1),
                        itemBuilder: (context, index) {
                          final item = items[index];
                          final label = item['label']?.toString() ?? '';
                          final subtitle = item['subtitle']?.toString() ?? '';
                          final source = item['source']?.toString() ?? '';
                          final kind = item['kind']?.toString() ?? '';
                          final id = item['id']?.toString() ?? '';
                          return ListTile(
                            leading: Icon(
                              switch (kind) {
                                'linux' => Icons.terminal_rounded,
                                'android' => Icons.android_rounded,
                                'folder' => Icons.folder_rounded,
                                _ => Icons.settings_rounded,
                              },
                              color: ShellSpaceTheme.primary,
                            ),
                            title: Text(label, style: ShellSpaceTheme.headingSm),
                            subtitle: Text(
                              subtitle.isNotEmpty ? '$source · $subtitle' : source,
                              style: ShellSpaceTheme.bodySm,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            onTap: () async {
                              Navigator.pop(sheetContext);
                              await ShellSpacePlatform.launchDesktopItem(
                                kind,
                                id,
                              );
                            },
                          );
                        },
                      );
                    },
                  ),
                ),
              ],
            ),
          );
        },
      ),
    ).whenComplete(controller.dispose);
  }

  Future<void> _showDisplayPresetPicker(
    BuildContext context,
    AppState state,
  ) async {
    const presets = [
      ('scaled_150', 'Balanced (150% scaled)', 'Recommended for phone screens'),
      ('scaled_125', 'Compact (125% scaled)', 'More screen space for editors'),
      ('scaled_175', 'Large (175% scaled)', 'Larger touch targets and text'),
      ('native_100', 'Native (100%)', 'Full device pixel resolution'),
      ('exact_1080p', '1080p HD (1920×1080)', 'Ideal for external displays / DeX'),
    ];
    final selected = await showDialog<String>(
      context: context,
      builder: (dialogContext) => SimpleDialog(
        title: const Text('Display resolution & scale'),
        children: [
          for (final (id, title, sub) in presets)
            ListTile(
              title: Text(title),
              subtitle: Text(sub),
              trailing: state.displayPreset == id
                  ? const Icon(Icons.check_rounded, color: ShellSpaceTheme.primary)
                  : null,
              onTap: () => Navigator.pop(dialogContext, id),
            ),
        ],
      ),
    );
    if (selected != null) {
      await state.setDisplayPreset(selected);
    }
  }

  Future<void> _confirmUnsetLauncher(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Change default launcher?'),
        content: const Text(
          'ShellSpace will stop opening automatically as your Home app. Android will ask you to choose another launcher.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Change launcher'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await ShellSpacePlatform.unsetDefaultLauncher();
    }
  }

  void _showTerminal(BuildContext context, AppState state) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => _TerminalSheet(state: state),
    );
  }

  void _showDebianTerminal(BuildContext context, AppState state) {
    _showTerminal(context, state);
    Future<void>.delayed(const Duration(milliseconds: 150), () {
      state.startDebianShell();
    });
  }
}

/// Simple terminal bottom sheet with command execution.
class _TerminalSheet extends StatefulWidget {
  final AppState state;
  const _TerminalSheet({required this.state});

  @override
  State<_TerminalSheet> createState() => _TerminalSheetState();
}

class _TerminalSheetState extends State<_TerminalSheet> {
  // Terminal panel stays dark in both themes for contrast.
  static const _panel = Color(0xFF0B0B0D);
  static const _panelRaised = Color(0xFF1C1C1E);
  static const _panelKey = Color(0xFF2C2C2E);
  static const _text = Color(0xFFE5E5EA);
  static const _muted = Color(0xFF8E8E93);
  static const _prompt = Color(0xFF30D158);

  /// Commands run this app session, newest last; shared across sheet openings.
  static final List<String> _history = [];

  final _controller = TextEditingController();
  final _focusNode = FocusNode();
  final _scrollController = ScrollController();
  int _historyIndex = -1;
  String _draft = '';
  String _lastText = '';
  bool _ctrlArmed = false;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_onStateChanged);
  }

  void _onStateChanged() {
    if (!mounted) return;
    setState(() {});
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 100),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  void dispose() {
    widget.state.removeListener(_onStateChanged);
    _controller.dispose();
    _focusNode.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _runCommand() async {
    final cmd = _controller.text.trim();
    // While a command runs, Enter answers it (an empty line accepts a default
    // such as apt's "[Y/n]"); otherwise empty input does nothing.
    if (cmd.isEmpty && !widget.state.isCommandRunning) return;
    if (cmd.isNotEmpty && (_history.isEmpty || _history.last != cmd)) {
      _history.add(cmd);
    }
    _historyIndex = -1;
    _setText('');
    await widget.state.executeCommand(cmd);
  }

  /// Copies the whole log, e.g. to paste install errors into a bug report.
  void _copyOutput() {
    Clipboard.setData(ClipboardData(text: widget.state.terminalOutput.join()));
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      const SnackBar(content: Text('Terminal output copied')),
    );
  }

  void _interrupt() {
    widget.state.interruptCommand();
    widget.state.appendTerminalOutput('\n^C\n');
  }

  // ── Input editing helpers ──

  void _setText(String text, {int? cursor}) {
    _lastText = text;
    _controller.value = TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: cursor ?? text.length),
    );
  }

  int get _cursor {
    final offset = _controller.selection.baseOffset;
    return offset < 0 ? _controller.text.length : offset;
  }

  void _insert(String value) {
    final text = _controller.text;
    final at = _cursor;
    _setText(text.replaceRange(at, at, value), cursor: at + value.length);
  }

  void _moveCursor(int delta) {
    final next = (_cursor + delta).clamp(0, _controller.text.length);
    _controller.selection = TextSelection.collapsed(offset: next);
  }

  void _historyStep(int direction) {
    if (_history.isEmpty) return;
    if (_historyIndex == -1) {
      if (direction > 0) return;
      _draft = _controller.text;
      _historyIndex = _history.length - 1;
    } else {
      _historyIndex += direction;
    }
    if (_historyIndex >= _history.length) {
      _historyIndex = -1;
      _setText(_draft);
      return;
    }
    _historyIndex = _historyIndex.clamp(0, _history.length - 1);
    _setText(_history[_historyIndex]);
  }

  /// Completes the current line from the most recent matching history entry.
  void _complete() {
    final prefix = _controller.text;
    if (prefix.isEmpty) return;
    for (final cmd in _history.reversed) {
      if (cmd.startsWith(prefix) && cmd != prefix) {
        _setText(cmd);
        return;
      }
    }
  }

  /// Ctrl shortcuts: the next letter typed after tapping CTRL.
  void _ctrlShortcut(String letter) {
    switch (letter.toLowerCase()) {
      case 'c':
        _interrupt();
      case 'l':
        widget.state.clearTerminal();
      case 'u':
        _setText('');
      case 'a':
        _controller.selection = const TextSelection.collapsed(offset: 0);
      case 'e':
        _moveCursor(_controller.text.length);
      case 'd':
        if (_controller.text.isEmpty) _interrupt();
    }
  }

  void _onChanged(String text) {
    if (_ctrlArmed && text.length == _lastText.length + 1) {
      final at = (_controller.selection.baseOffset - 1).clamp(0, text.length - 1);
      final letter = text[at];
      setState(() => _ctrlArmed = false);
      _setText(_lastText, cursor: at);
      _ctrlShortcut(letter);
      return;
    }
    _lastText = text;
  }

  void _onKey(String key) {
    HapticFeedback.selectionClick();
    switch (key) {
      case 'ESC':
        _setText('');
      case 'TAB':
        _complete();
      case 'CTRL':
        setState(() => _ctrlArmed = !_ctrlArmed);
      case '↑':
        _historyStep(-1);
      case '↓':
        _historyStep(1);
      case '←':
        _moveCursor(-1);
      case '→':
        _moveCursor(1);
      case 'HOME':
        _controller.selection = const TextSelection.collapsed(offset: 0);
      case 'END':
        _moveCursor(_controller.text.length);
      default:
        _insert(key);
    }
    if (!_focusNode.hasFocus) _focusNode.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final state = widget.state;
    final runtime = state.isProotTerminal
        ? 'Debian PRoot'
        : state.hasRoot
            ? 'chroot · ${_distroLabel(state.installedDistro)}'
            : 'Native · Termux';

    return DraggableScrollableSheet(
      initialChildSize: 0.78,
      minChildSize: 0.35,
      maxChildSize: 0.95,
      expand: false,
      builder: (context, _) {
        return Container(
          decoration: BoxDecoration(
            color: ShellSpaceTheme.surface,
            borderRadius: const BorderRadius.vertical(
              top: Radius.circular(ShellSpaceTheme.radiusXl),
            ),
            border: Border(top: BorderSide(color: ShellSpaceTheme.surfaceBorder)),
          ),
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom,
          ),
          child: Column(
            children: [
              const SizedBox(height: 10),
              Container(
                width: 38,
                height: 5,
                decoration: BoxDecoration(
                  color: ShellSpaceTheme.surfaceBorder,
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 14, 14, 12),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: ShellSpaceTheme.secondary.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(
                        Icons.terminal_rounded,
                        color: ShellSpaceTheme.secondary,
                        size: 21,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Terminal', style: ShellSpaceTheme.headingSm),
                          Text(runtime, style: ShellSpaceTheme.bodySm),
                        ],
                      ),
                    ),
                    _headerButton(
                      icon: Icons.copy_all_rounded,
                      color: ShellSpaceTheme.textSecondary,
                      tooltip: 'Copy output',
                      onTap: _copyOutput,
                    ),
                    const SizedBox(width: 8),
                    _headerButton(
                      icon: Icons.cleaning_services_rounded,
                      color: ShellSpaceTheme.textSecondary,
                      tooltip: 'Clear (Ctrl+L)',
                      onTap: state.clearTerminal,
                    ),
                    const SizedBox(width: 8),
                    _headerButton(
                      icon: Icons.stop_rounded,
                      color: ShellSpaceTheme.error,
                      tooltip: 'Stop command (Ctrl+C)',
                      onTap: _interrupt,
                    ),
                  ],
                ),
              ),
              Expanded(
                child: Container(
                  margin: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: _panel,
                    borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusLg),
                    border: Border.all(color: const Color(0xFF2C2C2E)),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    children: [
                      Expanded(
                        // One selection area so a drag can span many lines.
                        child: SelectionArea(
                          child: ListView.builder(
                            controller: _scrollController,
                            padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                            itemCount: state.terminalOutput.length,
                            itemBuilder: (context, index) {
                              final line = state.terminalOutput[index];
                              final isCommand = line.startsWith('\$');
                              return Text(
                                line,
                                style: ShellSpaceTheme.mono.copyWith(
                                  fontSize: 12.5,
                                  height: 1.45,
                                  color: isCommand ? _prompt : _text,
                                  fontWeight:
                                      isCommand ? FontWeight.w600 : FontWeight.w400,
                                ),
                              );
                            },
                          ),
                        ),
                      ),
                      _inputBar(),
                    ],
                  ),
                ),
              ),
              _keysBar(),
            ],
          ),
        );
      },
    );
  }

  Widget _headerButton({
    required IconData icon,
    required Color color,
    required String tooltip,
    required VoidCallback onTap,
  }) {
    return Tooltip(
      message: tooltip,
      child: Material(
        color: color.withValues(alpha: 0.12),
        shape: const CircleBorder(),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: SizedBox(
            width: 38,
            height: 38,
            child: Icon(icon, size: 19, color: color),
          ),
        ),
      ),
    );
  }

  Widget _inputBar() {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 6, 6, 6),
      decoration: const BoxDecoration(
        color: _panelRaised,
        border: Border(top: BorderSide(color: Color(0xFF2C2C2E))),
      ),
      child: Row(
        children: [
          Text(
            _ctrlArmed ? '^' : '\$',
            style: ShellSpaceTheme.mono.copyWith(
              color: _ctrlArmed ? ShellSpaceTheme.primary : _prompt,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              controller: _controller,
              focusNode: _focusNode,
              onChanged: _onChanged,
              onSubmitted: (_) => _runCommand(),
              autofocus: true,
              autocorrect: false,
              enableSuggestions: false,
              keyboardType: TextInputType.visiblePassword,
              textInputAction: TextInputAction.send,
              cursorColor: _prompt,
              style: ShellSpaceTheme.mono.copyWith(fontSize: 13.5, color: Colors.white),
              decoration: InputDecoration(
                border: InputBorder.none,
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(vertical: 10),
                hintText: _ctrlArmed ? 'Ctrl + letter (C, L, U, A, E)' : 'Enter a command',
                hintStyle: ShellSpaceTheme.mono.copyWith(fontSize: 13, color: _muted),
              ),
            ),
          ),
          Material(
            color: ShellSpaceTheme.primary,
            shape: const CircleBorder(),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: _runCommand,
              child: const SizedBox(
                width: 38,
                height: 38,
                child: Icon(Icons.arrow_upward_rounded, size: 20, color: Colors.white),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Esc/Tab/Ctrl/arrows/symbols row that sits just above the keyboard.
  Widget _keysBar() {
    const keys = [
      'ESC', 'TAB', 'CTRL', '↑', '↓', '←', '→', 'HOME', 'END',
      '-', '/', '|', '~', '>', '&', ';', '*', '\$',
    ];
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom > 0
            ? 6
            : 6 + MediaQuery.of(context).padding.bottom,
      ),
      child: SizedBox(
        height: 42,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          itemCount: keys.length,
          separatorBuilder: (_, _) => const SizedBox(width: 6),
          itemBuilder: (context, index) {
            final key = keys[index];
            final active = key == 'CTRL' && _ctrlArmed;
            return GestureDetector(
              onTap: () => _onKey(key),
              child: Container(
                constraints: const BoxConstraints(minWidth: 44),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: active
                      ? ShellSpaceTheme.primary
                      : ShellSpaceTheme.isDark
                          ? _panelKey
                          : ShellSpaceTheme.surfaceLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  key,
                  style: ShellSpaceTheme.mono.copyWith(
                    fontSize: key.length > 1 ? 12 : 15,
                    fontWeight: FontWeight.w700,
                    color: active ? Colors.white : ShellSpaceTheme.textPrimary,
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  String _distroLabel(String distro) {
    switch (distro) {
      case 'ubuntu-chroot':
        return 'Ubuntu 24.04';
      case 'termux-native':
        return 'Termux';
      default:
        return distro;
    }
  }
}

// ── Small Action Card widget ──

class _ActionCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final Color color;
  final Gradient? gradient;
  final VoidCallback onTap;

  const _ActionCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.color,
    this.gradient,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusLg),
        child: Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: gradient != null
                ? LinearGradient(
                    colors: [
                      color.withValues(alpha: 0.18),
                      color.withValues(alpha: 0.08),
                    ],
                  )
                : null,
            color: gradient == null ? ShellSpaceTheme.cardBg : null,
            borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusLg),
            border: Border.all(
              color: gradient == null
                  ? ShellSpaceTheme.surfaceBorder
                  : color.withValues(alpha: 0.24),
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(icon, color: color, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: ShellSpaceTheme.headingSm),
                    Text(
                      subtitle,
                      style: ShellSpaceTheme.bodySm,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                color: ShellSpaceTheme.textDim,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SettingsSectionLabel extends StatelessWidget {
  final String text;

  const _SettingsSectionLabel(this.text);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 10),
      child: Text(text.toUpperCase(), style: ShellSpaceTheme.label),
    );
  }
}

/// Rounded card that stacks [_SettingsRow]s with inset dividers.
class _SettingsGroup extends StatelessWidget {
  final List<Widget> children;

  const _SettingsGroup({required this.children});

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var i = 0; i < children.length; i++) {
      if (i > 0) {
        rows.add(Divider(
          height: 1,
          thickness: 1,
          indent: 62,
          color: ShellSpaceTheme.surfaceBorder,
        ));
      }
      rows.add(children[i]);
    }
    return Container(
      decoration: BoxDecoration(
        color: ShellSpaceTheme.cardBg,
        borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusLg),
        border: Border.all(color: ShellSpaceTheme.surfaceBorder),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(children: rows),
    );
  }
}

class _SettingsRow extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;

  const _SettingsRow({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    this.onTap,
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(14, 13, 12, 13),
          child: Row(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: color, size: 19),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: ShellSpaceTheme.headingSm.copyWith(fontSize: 15)),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: ShellSpaceTheme.bodySm,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              trailing ??
                  Icon(
                    Icons.chevron_right_rounded,
                    color: ShellSpaceTheme.textDim,
                  ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Selectable theme card with a two-tone preview of the palette.
class _ThemeOption extends StatelessWidget {
  final String label;
  final IconData icon;
  final List<Color> preview;
  final bool selected;
  final VoidCallback onTap;

  const _ThemeOption({
    required this.label,
    required this.icon,
    required this.preview,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: selected
              ? ShellSpaceTheme.primary.withValues(alpha: 0.12)
              : ShellSpaceTheme.cardBg,
          borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusMd),
          border: Border.all(
            color: selected ? ShellSpaceTheme.primary : ShellSpaceTheme.surfaceBorder,
            width: selected ? 1.6 : 1,
          ),
        ),
        child: Column(
          children: [
            Container(
              height: 54,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: ShellSpaceTheme.surfaceBorder),
                gradient: LinearGradient(
                  colors: [preview[0], preview[0], preview[1], preview[1]],
                  stops: const [0, 0.5, 0.5, 1],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              alignment: Alignment.center,
              child: Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.92),
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, size: 17, color: const Color(0xFF1C1C1E)),
              ),
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (selected) ...[
                  const Icon(
                    Icons.check_circle_rounded,
                    size: 15,
                    color: ShellSpaceTheme.primary,
                  ),
                  const SizedBox(width: 4),
                ],
                Text(
                  label,
                  style: ShellSpaceTheme.bodySm.copyWith(
                    color: selected ? ShellSpaceTheme.primary : ShellSpaceTheme.textSecondary,
                    fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Small rounded badge confirming a granted permission or completed step.
class _StatusPill extends StatelessWidget {
  final String label;
  final Color color;
  final IconData icon;

  const _StatusPill({
    required this.label,
    this.color = ShellSpaceTheme.accent,
    this.icon = Icons.check_circle_rounded,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(8, 5, 10, 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withValues(alpha: 0.35)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
          Text(
            label,
            style: ShellSpaceTheme.label.copyWith(color: color, letterSpacing: 0.1),
          ),
        ],
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:percent_indicator/circular_percent_indicator.dart';
import 'package:shellspace/theme/shellspace_theme.dart';
import 'package:shellspace/state/app_state.dart';
import 'package:shellspace/screens/home_screen.dart';

/// Setup progress screen — step 3 of setup wizard.
/// Shows download, extraction, and configuration progress.
class SetupProgressScreen extends StatefulWidget {
  const SetupProgressScreen({super.key});

  @override
  State<SetupProgressScreen> createState() => _SetupProgressScreenState();
}

class _SetupProgressScreenState extends State<SetupProgressScreen> {
  bool _started = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _startSetup();
    });
  }

  Future<void> _startSetup() async {
    if (_started) return;
    _started = true;
    final state = context.read<AppState>();

    final freeStorage = (state.deviceInfo['availableStorageMB'] as num?)
        ?.toInt();
    if (freeStorage != null && freeStorage < 2048) {
      final continueAnyway =
          await showDialog<bool>(
            context: context,
            builder: (dialogContext) => AlertDialog(
              icon: const Icon(
                Icons.storage_rounded,
                color: ShellSpaceTheme.warning,
                size: 38,
              ),
              title: const Text('Low storage'),
              content: Text(
                'Only $freeStorage MB is available. Desktop Essentials works best with at least 2 GB free. You can continue, but package installation may fail.',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(dialogContext, false),
                  child: const Text('Go back'),
                ),
                ElevatedButton(
                  onPressed: () => Navigator.pop(dialogContext, true),
                  child: const Text('Continue anyway'),
                ),
              ],
            ),
          ) ??
          false;
      if (!continueAnyway) {
        _started = false;
        if (mounted) Navigator.of(context).maybePop();
        return;
      }
    }

    final rooted = await state.detectRootForSetup();
    if (!mounted) return;

    var chosenDe = state.selectedDE;
    var chosenDistro = state.selectedDistro;
    var useRoot = rooted;

    final confirmed =
        await showDialog<bool>(
          context: context,
          barrierDismissible: false,
          builder: (dialogContext) => StatefulBuilder(
            builder: (dialogContext, setDialogState) => AlertDialog(
              icon: Icon(
                rooted
                    ? Icons.admin_panel_settings_rounded
                    : Icons.tune_rounded,
                color: rooted ? ShellSpaceTheme.accent : ShellSpaceTheme.primary,
                size: 36,
              ),
              title: Text(
                rooted ? 'Configure Rooted Workspace' : 'Configure Workspace',
              ),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (rooted) ...[
                      SwitchListTile.adaptive(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Use rooted Ubuntu/Kali chroot'),
                        subtitle: const Text(
                          'Turn off to use non-root native Termux mode instead',
                        ),
                        value: useRoot,
                        onChanged: (v) => setDialogState(() => useRoot = v),
                      ),
                      if (useRoot) ...[
                        const SizedBox(height: 8),
                        Text('LINUX DISTRIBUTION', style: ShellSpaceTheme.label),
                        const SizedBox(height: 6),
                        DropdownButtonFormField<String>(
                          initialValue: chosenDistro,
                          items: const [
                            DropdownMenuItem(
                              value: 'ubuntu',
                              child: Text('Ubuntu 24.04 Base'),
                            ),
                            DropdownMenuItem(
                              value: 'kali',
                              child: Text('Kali Linux NetHunter'),
                            ),
                          ],
                          onChanged: (v) {
                            if (v != null) setDialogState(() => chosenDistro = v);
                          },
                        ),
                      ],
                      const SizedBox(height: 14),
                    ],
                    Text('DESKTOP ENVIRONMENT', style: ShellSpaceTheme.label),
                    const SizedBox(height: 6),
                    DropdownButtonFormField<String>(
                      initialValue: chosenDe,
                      items: const [
                        DropdownMenuItem(
                          value: 'xfce4',
                          child: Text('XFCE4 (Recommended)'),
                        ),
                        DropdownMenuItem(
                          value: 'lxqt',
                          child: Text('LXQt (Lightweight)'),
                        ),
                        DropdownMenuItem(
                          value: 'mate',
                          child: Text('MATE Desktop'),
                        ),
                      ],
                      onChanged: (v) {
                        if (v != null) setDialogState(() => chosenDe = v);
                      },
                    ),
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(dialogContext, false),
                  child: const Text('Cancel'),
                ),
                ElevatedButton(
                  onPressed: () => Navigator.pop(dialogContext, true),
                  child: const Text('Start Setup'),
                ),
              ],
            ),
          ),
        ) ??
        false;

    if (!confirmed) {
      _started = false;
      if (mounted) Navigator.of(context).maybePop();
      return;
    }

    state.setSelectedDE(chosenDe);
    state.setSelectedDistro(chosenDistro);
    if (!mounted) return;
    state.runSetup(useRoot: useRoot);
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();

    // Determine overall phase
    final phase = _getPhase(state);

    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: ShellSpaceTheme.backgroundGradient,
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 32),
            child: Column(
              children: [
                Align(
                  alignment: Alignment.topRight,
                  child: IconButton(
                    onPressed: () => state.toggleThemeMode(),
                    tooltip: state.isDarkMode
                        ? 'Switch to Light Theme'
                        : 'Switch to Dark Theme',
                    icon: Icon(
                      state.isDarkMode
                          ? Icons.light_mode_rounded
                          : Icons.dark_mode_rounded,
                      color: ShellSpaceTheme.textMuted,
                      size: 20,
                    ),
                  ),
                ),
                const Spacer(flex: 1),

                // ── Circular Progress ──
                CircularPercentIndicator(
                      radius: 80,
                      lineWidth: 6,
                      percent: phase.progress.clamp(0.0, 1.0),
                      center: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            phase.icon,
                            size: 36,
                            color: phase.error
                                ? ShellSpaceTheme.error
                                : ShellSpaceTheme.primary,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${(phase.progress * 100).toInt()}%',
                            style: ShellSpaceTheme.headingSm.copyWith(
                              color: phase.error
                                  ? ShellSpaceTheme.error
                                  : ShellSpaceTheme.textPrimary,
                            ),
                          ),
                        ],
                      ),
                      progressColor: phase.error
                          ? ShellSpaceTheme.error
                          : ShellSpaceTheme.primary,
                      backgroundColor: ShellSpaceTheme.surfaceBorder,
                      circularStrokeCap: CircularStrokeCap.round,
                      animateFromLastPercent: true,
                      animation: true,
                      animationDuration: 500,
                    )
                    .animate()
                    .scale(
                      begin: const Offset(0.8, 0.8),
                      duration: 500.ms,
                      curve: Curves.easeOut,
                    )
                    .fadeIn(duration: 500.ms),

                const SizedBox(height: 32),

                // ── Phase Title ──
                Text(
                  phase.title,
                  style: ShellSpaceTheme.headingLg,
                  textAlign: TextAlign.center,
                ).animate().fadeIn(delay: 200.ms, duration: 400.ms),

                const SizedBox(height: 12),

                // ── Status Message ──
                Text(
                  phase.message,
                  style: ShellSpaceTheme.bodyMd.copyWith(
                    color: phase.error
                        ? ShellSpaceTheme.error
                        : ShellSpaceTheme.textSecondary,
                  ),
                  textAlign: TextAlign.center,
                ).animate().fadeIn(delay: 300.ms, duration: 400.ms),

                const SizedBox(height: 48),

                // ── Steps Checklist ──
                _buildChecklist(state),

                if (state.setupLog.isNotEmpty) ...[
                  const SizedBox(height: 20),
                  _buildInstallLog(state.setupLog),
                ],

                const Spacer(flex: 1),

                // ── Action Buttons ──
                if (phase.error) ...[
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: ElevatedButton(
                      onPressed: () {
                        state.clearError();
                        _started = false;
                        _startSetup();
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: ShellSpaceTheme.error,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text('Retry'),
                    ),
                  ),
                ] else if (phase.complete) ...[
                  SizedBox(
                        width: double.infinity,
                        height: 52,
                        child: ElevatedButton(
                          onPressed: () {
                            Navigator.of(context).pushAndRemoveUntil(
                              MaterialPageRoute(
                                builder: (_) => const HomeScreen(),
                              ),
                              (route) => false,
                            );
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: ShellSpaceTheme.accent,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          child: const Text('Launch ShellSpace'),
                        ),
                      )
                      .animate()
                      .fadeIn(duration: 500.ms)
                      .scale(
                        begin: const Offset(0.9, 0.9),
                        duration: 500.ms,
                        curve: Curves.elasticOut,
                      ),
                ],

                const SizedBox(height: 48),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildChecklist(AppState state) {
    final isChroot = state.hasRoot;
    if (!isChroot) {
      final progress = state.extractProgress;
      return _checklistColumn([
        _ChecklistItem(
          label: 'Bootstrap environment',
          done: progress >= 0.08,
          active: progress < 0.08,
          progress: progress < 0.08 ? progress / 0.08 : null,
        ),
        _ChecklistItem(
          label: 'Configure package repositories',
          done: progress >= 0.24,
          active: progress >= 0.08 && progress < 0.24,
        ),
        _ChecklistItem(
          label: 'Install Desktop Essentials',
          done: progress >= 0.70,
          active: progress >= 0.24 && progress < 0.70,
        ),
        _ChecklistItem(
          label: 'Finalize Desktop Essentials',
          done: state.isSetupComplete,
          active: progress >= 0.70 && !state.isSetupComplete,
        ),
      ]);
    }

    final steps = [
      _ChecklistItem(
        label: isChroot ? 'Root access confirmed' : 'Bootstrap environment',
        done:
            state.hasRoot ||
            (!state.isDownloading && state.downloadProgress == 0),
        active: false,
      ),
      _ChecklistItem(
        label: isChroot ? 'Download Ubuntu rootfs' : 'Install native packages',
        done: state.downloadProgress >= 1.0,
        active: state.isDownloading,
        progress: state.isDownloading ? state.downloadProgress : null,
      ),
      _ChecklistItem(
        label: isChroot ? 'Extract rootfs' : 'Configure desktop',
        done: state.extractProgress >= 1.0,
        active: state.isExtracting,
        progress: state.isExtracting ? state.extractProgress : null,
      ),
      _ChecklistItem(
        label: 'Configure Linux',
        done: state.isSetupComplete,
        active: state.extractProgress >= 1.0 && !state.isSetupComplete,
      ),
    ];

    return _checklistColumn(steps);
  }

  Widget _buildInstallLog(String log) {
    final cleanLog = log.replaceAll(RegExp(r'\x1B\[[0-?]*[ -/]*[@-~]'), '');
    return Container(
      width: double.infinity,
      height: 150,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF080D18),
        border: Border.all(color: const Color(0xFF2C2C2E)),
        borderRadius: BorderRadius.circular(12),
      ),
      child: SingleChildScrollView(
        reverse: true,
        child: Text(
          cleanLog,
          // The log panel stays dark in both themes, so its text is always light.
          style: ShellSpaceTheme.monoSm.copyWith(
            color: const Color(0xFFE5E5EA),
            height: 1.35,
          ),
        ),
      ),
    );
  }

  Widget _checklistColumn(List<_ChecklistItem> steps) {
    return Column(
      children: steps
          .asMap()
          .entries
          .map((entry) {
            final item = entry.value;
            return Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  // Status icon
                  SizedBox(
                    width: 24,
                    height: 24,
                    child: item.done
                        ? Icon(
                            Icons.check_circle,
                            color: ShellSpaceTheme.accent,
                            size: 20,
                          )
                        : item.active
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: ShellSpaceTheme.primary,
                            ),
                          )
                        : Icon(
                            Icons.circle_outlined,
                            color: ShellSpaceTheme.textDim,
                            size: 20,
                          ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      item.label,
                      style: ShellSpaceTheme.bodyMd.copyWith(
                        color: item.done
                            ? ShellSpaceTheme.textPrimary
                            : item.active
                            ? ShellSpaceTheme.textSecondary
                            : ShellSpaceTheme.textDim,
                      ),
                    ),
                  ),
                  if (item.progress != null)
                    Text(
                      '${(item.progress! * 100).toInt()}%',
                      style: ShellSpaceTheme.monoSm.copyWith(
                        color: ShellSpaceTheme.primary,
                      ),
                    ),
                ],
              ),
            );
          })
          .toList()
          .animate(interval: 100.ms)
          .fadeIn(delay: 400.ms, duration: 300.ms)
          .slideX(begin: -0.05, duration: 300.ms),
    );
  }

  _PhaseInfo _getPhase(AppState state) {
    if (state.errorMessage != null) {
      return _PhaseInfo(
        title: 'Setup Failed',
        message: state.errorMessage!,
        progress: 0,
        icon: Icons.error_outline_rounded,
        error: true,
        complete: false,
      );
    }

    if (state.isDownloading) {
      return _PhaseInfo(
        title: 'Downloading',
        message: state.downloadStatus.isNotEmpty
            ? state.downloadStatus
            : 'Preparing download...',
        progress: state.downloadProgress * 0.5, // 0–50% of total
        icon: Icons.cloud_download_rounded,
        error: false,
        complete: false,
      );
    }

    if (state.isExtracting || state.isInstallingDE) {
      if (!state.hasRoot) {
        return _PhaseInfo(
          title: state.extractProgress < 0.08
              ? 'Preparing Runtime'
              : 'Installing Linux',
          message: state.extractStatus.isNotEmpty
              ? state.extractStatus
              : 'Preparing native Termux environment...',
          progress: state.extractProgress,
          icon: state.extractProgress < 0.08
              ? Icons.inventory_2_rounded
              : Icons.terminal_rounded,
          error: false,
          complete: false,
        );
      }
      return _PhaseInfo(
        title: state.isInstallingDE ? 'Installing Desktop' : 'Extracting',
        message: state.extractStatus.isNotEmpty
            ? state.extractStatus
            : 'Extracting filesystem...',
        progress: 0.5 + state.extractProgress * 0.4, // 50–90% of total
        icon: state.isInstallingDE
            ? Icons.desktop_windows_rounded
            : Icons.unarchive_rounded,
        error: false,
        complete: false,
      );
    }

    if (state.isSetupComplete) {
      return _PhaseInfo(
        title: 'Setup Complete!',
        message: 'Your Linux desktop is ready to launch.',
        progress: 1.0,
        icon: Icons.check_circle_rounded,
        error: false,
        complete: true,
      );
    }

    // Default: not started yet
    return _PhaseInfo(
      title: 'Setting Up',
      message: 'Initializing...',
      progress: 0,
      icon: Icons.settings_rounded,
      error: false,
      complete: false,
    );
  }
}

class _PhaseInfo {
  final String title;
  final String message;
  final double progress;
  final IconData icon;
  final bool error;
  final bool complete;

  _PhaseInfo({
    required this.title,
    required this.message,
    required this.progress,
    required this.icon,
    required this.error,
    required this.complete,
  });
}

class _ChecklistItem {
  final String label;
  final bool done;
  final bool active;
  final double? progress;

  _ChecklistItem({
    required this.label,
    required this.done,
    required this.active,
    this.progress,
  });
}

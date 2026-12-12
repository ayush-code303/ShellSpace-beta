import 'package:shellspace/services/platform_bridge.dart';
import 'package:shellspace/theme/shellspace_theme.dart';
import 'package:shellspace/widgets/shellspace_ui.dart';
import 'package:flutter/material.dart';

/// How much space Linux uses on the phone, with a one-tap package cache clean-up.
class StorageScreen extends StatefulWidget {
  const StorageScreen({super.key});

  @override
  State<StorageScreen> createState() => _StorageScreenState();
}

class _StorageScreenState extends State<StorageScreen> {
  Map<String, dynamic>? _info;
  String? _loadError;
  bool _cleaning = false;

  static const _systemColor = ShellSpaceTheme.primary;
  static const _homeColor = Color(0xFFBF5AF2);
  static const _cacheColor = ShellSpaceTheme.warning;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loadError = null);
    try {
      final info = await ShellSpacePlatform.getStorageInfo();
      if (mounted) setState(() => _info = info);
    } catch (e) {
      if (mounted) setState(() => _loadError = '$e');
    }
  }

  int _bytes(String key) => (_info?[key] as num?)?.toInt() ?? 0;

  Future<void> _clean() async {
    setState(() => _cleaning = true);
    final freed = await ShellSpacePlatform.cleanPackageCache();
    await _load();
    if (!mounted) return;
    setState(() => _cleaning = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          freed < 0 ? 'Could not clean the package cache' : 'Freed ${_format(freed)}',
        ),
        backgroundColor: freed < 0 ? ShellSpaceTheme.error : ShellSpaceTheme.success,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: BoxDecoration(gradient: ShellSpaceTheme.backgroundGradient),
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ShellSpacePageHeader(
                title: 'Storage',
                subtitle: 'Space used by Linux on this phone',
              ),
              Expanded(
                child: _loadError != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              ShellSpaceEmptyCard(
                                icon: Icons.error_outline_rounded,
                                title: 'Could not load storage',
                                subtitle: _loadError!,
                              ),
                              const SizedBox(height: 16),
                              FilledButton(
                                onPressed: _load,
                                child: const Text('Retry'),
                              ),
                            ],
                          ),
                        ),
                      )
                    : _info == null
                    ? const Center(child: CircularProgressIndicator())
                    : RefreshIndicator(onRefresh: _load, child: _content()),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _content() {
    final system = _bytes('system');
    final home = _bytes('home');
    final cache = _bytes('cache');
    final linux = system + home + cache;
    final free = _bytes('deviceFree');
    final total = _bytes('deviceTotal');
    final other = (total - free - linux).clamp(0, total);
    final packages = _bytes('packages');

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
      children: [
        ShellSpaceGroupCard(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('LINUX USES', style: ShellSpaceTheme.label),
                const SizedBox(height: 6),
                Text(
                  _format(linux),
                  style: ShellSpaceTheme.headingXl.copyWith(fontSize: 32),
                ),
                Text(
                  '$packages packages · ${_format(free)} free of ${_format(total)}',
                  style: ShellSpaceTheme.bodySm,
                ),
                const SizedBox(height: 18),
                _usageBar(total, [
                  (system, _systemColor),
                  (home, _homeColor),
                  (cache, _cacheColor),
                  (other, ShellSpaceTheme.textDim.withValues(alpha: 0.45)),
                ]),
                const SizedBox(height: 16),
                _legend('Linux system', system, _systemColor),
                _legend('Your files (home)', home, _homeColor),
                _legend('Package cache', cache, _cacheColor),
                _legend('Other apps & Android', other, ShellSpaceTheme.textDim),
                _legend('Free', free, ShellSpaceTheme.surfaceBorder),
              ],
            ),
          ),
        ),
        const SizedBox(height: 26),
        ShellSpaceSectionLabel('Clean up'),
        const SizedBox(height: 10),
        ShellSpaceGroupCard(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: _cacheColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.cleaning_services_rounded,
                    color: _cacheColor,
                    size: 21,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Package cache',
                        style: ShellSpaceTheme.headingSm.copyWith(fontSize: 15),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        cache > 0
                            ? '${_format(cache)} of downloaded package files'
                            : 'Nothing to clean',
                        style: ShellSpaceTheme.bodySm,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                _cleaning
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(strokeWidth: 2.4),
                      )
                    : Material(
                        color: _cacheColor.withValues(alpha: cache > 0 ? 0.16 : 0.06),
                        borderRadius: BorderRadius.circular(20),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(20),
                          onTap: cache > 0 ? _clean : null,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 7,
                            ),
                            child: Text(
                              'CLEAN',
                              style: ShellSpaceTheme.label.copyWith(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.4,
                                color: _cacheColor.withValues(
                                  alpha: cache > 0 ? 1 : 0.4,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4),
          child: Text(
            'Cleaning removes downloaded installers only. Installed apps and your files stay.',
            style: ShellSpaceTheme.bodySm,
          ),
        ),
      ],
    );
  }

  Widget _usageBar(int total, List<(int, Color)> parts) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(8),
      child: Container(
        height: 14,
        color: ShellSpaceTheme.surfaceLight,
        child: Row(
          children: [
            for (final (bytes, color) in parts)
              if (total > 0 && bytes > 0)
                Expanded(
                  // Keep tiny slices visible.
                  flex: (bytes * 1000 ~/ total).clamp(4, 1000),
                  child: Container(color: color),
                ),
            Expanded(
              flex: ((total - parts.fold<int>(0, (sum, p) => sum + p.$1)) * 1000 ~/
                      (total == 0 ? 1 : total))
                  .clamp(1, 1000),
              child: const SizedBox(),
            ),
          ],
        ),
      ),
    );
  }

  Widget _legend(String label, int bytes, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(label, style: ShellSpaceTheme.bodyMd)),
          Text(
            _format(bytes),
            style: ShellSpaceTheme.bodyMd.copyWith(
              color: ShellSpaceTheme.textPrimary,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  static String _format(int bytes) {
    if (bytes >= 1024 * 1024 * 1024) {
      return '${(bytes / (1024 * 1024 * 1024)).toStringAsFixed(1)} GB';
    }
    if (bytes >= 1024 * 1024) return '${(bytes / (1024 * 1024)).toStringAsFixed(0)} MB';
    if (bytes >= 1024) return '${(bytes / 1024).toStringAsFixed(0)} KB';
    return '$bytes B';
  }
}

import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:shellspace/services/platform_bridge.dart';
import 'package:shellspace/theme/shellspace_theme.dart';
import 'package:shellspace/widgets/shellspace_ui.dart';

class DesktopToolsScreen extends StatefulWidget {
  const DesktopToolsScreen({super.key});

  @override
  State<DesktopToolsScreen> createState() => _DesktopToolsScreenState();
}

class _DesktopToolsScreenState extends State<DesktopToolsScreen> {
  static const _maxDockApps = 8;

  final _dockSearchController = TextEditingController();
  int _tab = 0;
  List<Map<String, dynamic>> _androidApps = const [];
  List<String> _dockPackages = const [];
  List<Map<String, dynamic>> _snapshots = const [];
  bool _dockBusy = true;
  bool _snapshotBusy = false;

  @override
  void initState() {
    super.initState();
    _loadDock();
    _loadSnapshots();
  }

  @override
  void dispose() {
    _dockSearchController.dispose();
    super.dispose();
  }

  Future<void> _loadDock() async {
    try {
      final values = await Future.wait([
        ShellSpacePlatform.getAndroidApps(),
        ShellSpacePlatform.getDockPackages(),
      ]);
      if (!mounted) return;
      setState(() {
        _androidApps = values[0] as List<Map<String, dynamic>>;
        _dockPackages = values[1] as List<String>;
        _dockBusy = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() => _dockBusy = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not load dock apps: $error')),
      );
    }
  }

  Future<void> _saveDock(List<String> packages) async {
    setState(() {
      _dockPackages = packages;
      _dockBusy = true;
    });
    final saved = await ShellSpacePlatform.saveDockPackages(packages);
    if (!mounted) return;
    setState(() => _dockBusy = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(saved ? 'Dock updated' : 'Could not update dock')),
    );
  }

  Future<void> _loadSnapshots() async {
    try {
      final snapshots = await ShellSpacePlatform.listDesktopSnapshots();
      if (mounted) setState(() => _snapshots = snapshots);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not load snapshots: $error')),
        );
      }
    }
  }

  Future<void> _createSnapshot() async {
    setState(() => _snapshotBusy = true);
    try {
      await ShellSpacePlatform.createDesktopSnapshot();
      await _loadSnapshots();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Desktop snapshot created')),
        );
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Snapshot failed: $error')));
      }
    } finally {
      if (mounted) setState(() => _snapshotBusy = false);
    }
  }

  Future<void> _restoreSnapshot(String name) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Restore this snapshot?'),
        content: const Text(
          'The Linux session will stop. Current home files and settings will be replaced, and missing packages will be restored.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Restore'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    setState(() => _snapshotBusy = true);
    try {
      final restored = await ShellSpacePlatform.restoreDesktopSnapshot(name);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(restored ? 'Snapshot restored' : 'Restore failed'),
          ),
        );
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('Restore failed: $error')));
      }
    } finally {
      if (mounted) setState(() => _snapshotBusy = false);
    }
  }

  Future<void> _deleteSnapshot(String name) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete snapshot?'),
        content: Text(name),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: ShellSpaceTheme.error),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      final deleted = await ShellSpacePlatform.deleteDesktopSnapshot(name);
      await _loadSnapshots();
      if (mounted && !deleted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not delete snapshot')),
        );
      }
    }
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
                title: 'Desktop Tools',
                subtitle: 'Dock apps and desktop backups',
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
                child: ShellSpaceSegmentedTabs(
                  labels: const ['Dock', 'Backups'],
                  icons: const [
                    Icons.space_dashboard_rounded,
                    Icons.history_rounded,
                  ],
                  selected: _tab,
                  onChanged: (index) => setState(() => _tab = index),
                ),
              ),
              Expanded(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 200),
                  child: _tab == 0
                      ? KeyedSubtree(key: const ValueKey('dock'), child: _dockTab())
                      : KeyedSubtree(
                          key: const ValueKey('backups'),
                          child: _backupsTab(),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _dockTab() {
    if (_dockBusy && _androidApps.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    final byPackage = {
      for (final app in _androidApps) app['package'].toString(): app,
    };
    final query = _dockSearchController.text.trim().toLowerCase();
    final dockFull = _dockPackages.length >= _maxDockApps;
    final available = _androidApps
        .where((app) {
          if (_dockPackages.contains(app['package'])) return false;
          return query.isEmpty ||
              app['label'].toString().toLowerCase().contains(query) ||
              app['package'].toString().toLowerCase().contains(query);
        })
        .take(30)
        .toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
      children: [
        Row(
          children: [
            ShellSpaceSectionLabel('Pinned to dock'),
            const Spacer(),
            if (_dockBusy)
              const Padding(
                padding: EdgeInsets.only(right: 8),
                child: SizedBox(
                  width: 14,
                  height: 14,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
              ),
            _CountPill(count: _dockPackages.length, max: _maxDockApps),
          ],
        ),
        const SizedBox(height: 10),
        if (_dockPackages.isEmpty)
          ShellSpaceEmptyCard(
            icon: Icons.push_pin_outlined,
            title: 'No apps pinned',
            subtitle: 'Add Android apps below to launch them from the Linux dock.',
          )
        else
          ShellSpaceGroupCard(
            child: ReorderableListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              buildDefaultDragHandles: false,
              itemCount: _dockPackages.length,
              proxyDecorator: (child, _, _) => Material(
                color: ShellSpaceTheme.cardBg,
                elevation: 6,
                borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusMd),
                child: child,
              ),
              onReorderItem: (oldIndex, newIndex) {
                final next = [..._dockPackages];
                final value = next.removeAt(oldIndex);
                next.insert(newIndex, value);
                _saveDock(next);
              },
              itemBuilder: (context, index) {
                final package = _dockPackages[index];
                final app = byPackage[package];
                return Column(
                  key: ValueKey(package),
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (index > 0) ShellSpaceInsetDivider(),
                    _AppRow(
                      package: package,
                      label: app?['label']?.toString() ?? package,
                      leading: ReorderableDragStartListener(
                        index: index,
                        child: Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: Icon(
                            Icons.drag_indicator_rounded,
                            color: ShellSpaceTheme.textDim,
                            size: 20,
                          ),
                        ),
                      ),
                      trailing: _RoundIconButton(
                        icon: Icons.close_rounded,
                        color: ShellSpaceTheme.error,
                        tooltip: 'Remove from dock',
                        onTap: _dockBusy
                            ? null
                            : () => _saveDock([..._dockPackages]..remove(package)),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        const SizedBox(height: 28),
        ShellSpaceSectionLabel('Add an Android app'),
        const SizedBox(height: 10),
        ShellSpaceSearchField(
          controller: _dockSearchController,
          hint: 'Search installed apps',
          onChanged: (_) => setState(() {}),
        ),
        if (dockFull) ...[
          const SizedBox(height: 10),
          Text(
            'The dock is full. Remove an app to add another.',
            style: ShellSpaceTheme.bodySm.copyWith(color: ShellSpaceTheme.warning),
          ),
        ],
        const SizedBox(height: 12),
        if (available.isEmpty)
          ShellSpaceEmptyCard(
            icon: Icons.search_off_rounded,
            title: 'No matching apps',
            subtitle: query.isEmpty
                ? 'Every installed app is already pinned.'
                : 'Try a different name.',
          )
        else
          ShellSpaceGroupCard(
            child: Column(
              children: [
                for (var i = 0; i < available.length; i++) ...[
                  if (i > 0) ShellSpaceInsetDivider(),
                  _AppRow(
                    package: available[i]['package'].toString(),
                    label: available[i]['label'].toString(),
                    trailing: _RoundIconButton(
                      icon: Icons.add_rounded,
                      color: ShellSpaceTheme.primary,
                      tooltip: 'Add to dock',
                      onTap: _dockBusy || dockFull
                          ? null
                          : () => _saveDock([
                                ..._dockPackages,
                                available[i]['package'].toString(),
                              ]),
                    ),
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }

  Widget _backupsTab() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
      children: [
        ShellSpaceGroupCard(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    _IconTile(icon: Icons.backup_rounded, color: ShellSpaceTheme.primary),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Desktop snapshot', style: ShellSpaceTheme.headingSm),
                          const SizedBox(height: 2),
                          Text(
                            'Home files, desktop settings, wallpaper and installed packages',
                            style: ShellSpaceTheme.bodySm,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: _snapshotBusy ? null : _createSnapshot,
                    icon: _snapshotBusy
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Icon(Icons.add_rounded),
                    label: Text(_snapshotBusy ? 'Working…' : 'Create snapshot'),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 28),
        Row(
          children: [
            ShellSpaceSectionLabel('Snapshots'),
            const Spacer(),
            if (_snapshots.isNotEmpty)
              Text('${_snapshots.length}', style: ShellSpaceTheme.bodySm),
          ],
        ),
        const SizedBox(height: 10),
        if (_snapshots.isEmpty)
          ShellSpaceEmptyCard(
            icon: Icons.inventory_2_outlined,
            title: 'No snapshots yet',
            subtitle: 'Create one before big changes so you can roll back.',
          )
        else
          ShellSpaceGroupCard(
            child: Column(
              children: [
                for (var i = 0; i < _snapshots.length; i++) ...[
                  if (i > 0) ShellSpaceInsetDivider(),
                  _snapshotRow(_snapshots[i]),
                ],
              ],
            ),
          ),
      ],
    );
  }

  Widget _snapshotRow(Map<String, dynamic> snapshot) {
    final name = snapshot['name']?.toString() ?? 'Snapshot';
    final createdMs = (snapshot['created'] as num?)?.toInt() ?? 0;
    final created = DateTime.fromMillisecondsSinceEpoch(createdMs).toLocal();
    final size = _formatBytes((snapshot['sizeBytes'] as num?)?.toInt() ?? 0);
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 12, 6, 12),
      child: Row(
        children: [
          _IconTile(icon: Icons.inventory_2_rounded, color: ShellSpaceTheme.accent),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  name,
                  style: ShellSpaceTheme.headingSm.copyWith(fontSize: 15),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text('${_formatDate(created)} · $size', style: ShellSpaceTheme.bodySm),
              ],
            ),
          ),
          PopupMenuButton<String>(
            icon: Icon(Icons.more_horiz_rounded, color: ShellSpaceTheme.textMuted),
            color: ShellSpaceTheme.surfaceLight,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusMd),
            ),
            onSelected: (value) => value == 'restore'
                ? _restoreSnapshot(name)
                : _deleteSnapshot(name),
            itemBuilder: (_) => [
              PopupMenuItem(
                value: 'restore',
                child: Row(
                  children: [
                    Icon(Icons.restore_rounded, size: 18, color: ShellSpaceTheme.textPrimary),
                    const SizedBox(width: 10),
                    const Text('Restore'),
                  ],
                ),
              ),
              const PopupMenuItem(
                value: 'delete',
                child: Row(
                  children: [
                    Icon(Icons.delete_outline_rounded, size: 18, color: ShellSpaceTheme.error),
                    SizedBox(width: 10),
                    Text('Delete', style: TextStyle(color: ShellSpaceTheme.error)),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _formatDate(DateTime date) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final hour = date.hour.toString().padLeft(2, '0');
    final minute = date.minute.toString().padLeft(2, '0');
    return '${date.day} ${months[date.month - 1]} ${date.year}, $hour:$minute';
  }

  String _formatBytes(int bytes) {
    if (bytes >= 1024 * 1024 * 1024) {
      return '${(bytes / (1024 * 1024 * 1024)).toStringAsFixed(1)} GB';
    }
    if (bytes >= 1024 * 1024) {
      return '${(bytes / (1024 * 1024)).toStringAsFixed(1)} MB';
    }
    return '${(bytes / 1024).toStringAsFixed(1)} KB';
  }
}

// ── Building blocks ──

class _IconTile extends StatelessWidget {
  final IconData icon;
  final Color color;

  const _IconTile({required this.icon, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 42,
      height: 42,
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Icon(icon, color: color, size: 21),
    );
  }
}

class _CountPill extends StatelessWidget {
  final int count;
  final int max;

  const _CountPill({required this.count, required this.max});

  @override
  Widget build(BuildContext context) {
    final full = count >= max;
    final color = full ? ShellSpaceTheme.warning : ShellSpaceTheme.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        '$count of $max',
        style: ShellSpaceTheme.label.copyWith(color: color, letterSpacing: 0.1),
      ),
    );
  }
}

class _RoundIconButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String tooltip;
  final VoidCallback? onTap;

  const _RoundIconButton({
    required this.icon,
    required this.color,
    required this.tooltip,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: color.withValues(alpha: enabled ? 0.14 : 0.06),
        shape: const CircleBorder(),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: SizedBox(
            width: 34,
            height: 34,
            child: Icon(
              icon,
              size: 19,
              color: enabled ? color : color.withValues(alpha: 0.35),
            ),
          ),
        ),
      ),
    );
  }
}

/// One Android app: icon, name and package, with optional leading/trailing controls.
class _AppRow extends StatelessWidget {
  final String package;
  final String label;
  final Widget? leading;
  final Widget trailing;

  const _AppRow({
    required this.package,
    required this.label,
    required this.trailing,
    this.leading,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(leading == null ? 14 : 8, 10, 12, 10),
      child: Row(
        children: [
          ?leading,
          _AppIcon(package: package, label: label),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: ShellSpaceTheme.headingSm.copyWith(fontSize: 15),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 1),
                Text(
                  package,
                  style: ShellSpaceTheme.bodySm.copyWith(fontSize: 12),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          trailing,
        ],
      ),
    );
  }
}

/// Launcher icon loaded from Android once and cached; falls back to a letter tile.
class _AppIcon extends StatefulWidget {
  final String package;
  final String label;

  const _AppIcon({required this.package, required this.label});

  static final Map<String, Future<Uint8List?>> _cache = {};

  @override
  State<_AppIcon> createState() => _AppIconState();
}

class _AppIconState extends State<_AppIcon> {
  late Future<Uint8List?> _icon;

  @override
  void initState() {
    super.initState();
    _icon = _load();
  }

  @override
  void didUpdateWidget(covariant _AppIcon oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.package != widget.package) _icon = _load();
  }

  Future<Uint8List?> _load() => _AppIcon._cache.putIfAbsent(
        widget.package,
        () => ShellSpacePlatform.getAppIcon(widget.package).catchError((_) => null),
      );

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Uint8List?>(
      future: _icon,
      builder: (context, snapshot) {
        final bytes = snapshot.data;
        if (bytes != null) {
          return ClipRRect(
            borderRadius: BorderRadius.circular(11),
            child: Image.memory(
              bytes,
              width: 42,
              height: 42,
              gaplessPlayback: true,
              filterQuality: FilterQuality.medium,
            ),
          );
        }
        final letter = widget.label.isEmpty ? '?' : widget.label[0].toUpperCase();
        return Container(
          width: 42,
          height: 42,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: ShellSpaceTheme.primary.withValues(alpha: 0.14),
            borderRadius: BorderRadius.circular(11),
          ),
          child: Text(
            letter,
            style: ShellSpaceTheme.headingSm.copyWith(color: ShellSpaceTheme.primary),
          ),
        );
      },
    );
  }
}

import 'package:flutter/material.dart';
import 'package:shellspace/theme/shellspace_theme.dart';

/// Shared building blocks for ShellSpace's grouped-card screens.

/// Page header: round back button, title and subtitle.
class ShellSpacePageHeader extends StatelessWidget {
  final String title;
  final String subtitle;

  const ShellSpacePageHeader({super.key, required this.title, required this.subtitle});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 20, 0),
      child: Row(
        children: [
          ShellSpaceCircleButton(
            icon: Icons.arrow_back_rounded,
            onTap: () => Navigator.of(context).maybePop(),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: ShellSpaceTheme.headingMd),
                Text(subtitle, style: ShellSpaceTheme.bodySm),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class ShellSpaceCircleButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;

  const ShellSpaceCircleButton({super.key, required this.icon, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: ShellSpaceTheme.surfaceLight,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: SizedBox(
          width: 42,
          height: 42,
          child: Icon(icon, color: ShellSpaceTheme.textPrimary, size: 21),
        ),
      ),
    );
  }
}

class ShellSpaceSectionLabel extends StatelessWidget {
  final String text;

  const ShellSpaceSectionLabel(this.text, {super.key});

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(left: 4),
        child: Text(text.toUpperCase(), style: ShellSpaceTheme.label),
      );
}

/// Rounded card that holds a list of rows.
class ShellSpaceGroupCard extends StatelessWidget {
  final Widget child;

  const ShellSpaceGroupCard({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: ShellSpaceTheme.cardBg,
        borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusLg),
        border: Border.all(color: ShellSpaceTheme.surfaceBorder),
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(color: Colors.transparent, child: child),
    );
  }
}

class ShellSpaceInsetDivider extends StatelessWidget {
  final double indent;

  const ShellSpaceInsetDivider({super.key, this.indent = 70});

  @override
  Widget build(BuildContext context) => Divider(
        height: 1,
        thickness: 1,
        indent: indent,
        color: ShellSpaceTheme.surfaceBorder,
      );
}

class ShellSpaceEmptyCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const ShellSpaceEmptyCard({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return ShellSpaceGroupCard(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
        child: Column(
          children: [
            Icon(icon, size: 30, color: ShellSpaceTheme.textDim),
            const SizedBox(height: 10),
            Text(title, style: ShellSpaceTheme.headingSm),
            const SizedBox(height: 4),
            Text(subtitle, style: ShellSpaceTheme.bodySm, textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }
}

/// Rounded search field matching the card style.
class ShellSpaceSearchField extends StatelessWidget {
  final TextEditingController controller;
  final String hint;
  final ValueChanged<String> onChanged;
  final bool busy;

  const ShellSpaceSearchField({
    super.key,
    required this.controller,
    required this.hint,
    required this.onChanged,
    this.busy = false,
  });

  @override
  Widget build(BuildContext context) {
    final border = OutlineInputBorder(
      borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusMd),
      borderSide: BorderSide(color: ShellSpaceTheme.surfaceBorder),
    );
    return TextField(
      controller: controller,
      onChanged: onChanged,
      style: ShellSpaceTheme.bodyMd.copyWith(color: ShellSpaceTheme.textPrimary),
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: ShellSpaceTheme.bodyMd.copyWith(color: ShellSpaceTheme.textMuted),
        prefixIcon: Icon(Icons.search_rounded, color: ShellSpaceTheme.textMuted),
        suffixIcon: busy
            ? const Padding(
                padding: EdgeInsets.all(15),
                child: SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
              )
            : controller.text.isEmpty
                ? null
                : IconButton(
                    icon: Icon(Icons.cancel_rounded, color: ShellSpaceTheme.textDim),
                    onPressed: () {
                      controller.clear();
                      onChanged('');
                    },
                  ),
        filled: true,
        fillColor: ShellSpaceTheme.cardBg,
        contentPadding: const EdgeInsets.symmetric(vertical: 14),
        border: border,
        enabledBorder: border,
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(ShellSpaceTheme.radiusMd),
          borderSide: const BorderSide(color: ShellSpaceTheme.primary, width: 1.4),
        ),
      ),
    );
  }
}

/// iOS-style segmented control with a sliding highlight.
class ShellSpaceSegmentedTabs extends StatelessWidget {
  final List<String> labels;
  final List<IconData> icons;
  final int selected;
  final ValueChanged<int> onChanged;

  const ShellSpaceSegmentedTabs({
    super.key,
    required this.labels,
    required this.icons,
    required this.selected,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 44,
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: ShellSpaceTheme.surfaceLight,
        borderRadius: BorderRadius.circular(14),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final segmentWidth = constraints.maxWidth / labels.length;
          return Stack(
            children: [
              AnimatedPositioned(
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeOutCubic,
                left: segmentWidth * selected,
                top: 0,
                bottom: 0,
                width: segmentWidth,
                child: Container(
                  decoration: BoxDecoration(
                    color: ShellSpaceTheme.isDark ? ShellSpaceTheme.surfaceBorder : Colors.white,
                    borderRadius: BorderRadius.circular(10),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.12),
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                ),
              ),
              Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (var i = 0; i < labels.length; i++)
                    Expanded(
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => onChanged(i),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            // Four or more segments: labels only, icons would not fit.
                            if (labels.length < 4) ...[
                            Icon(
                              icons[i],
                              size: 17,
                              color: i == selected
                                  ? ShellSpaceTheme.textPrimary
                                  : ShellSpaceTheme.textMuted,
                            ),
                            const SizedBox(width: 6),
                            ],
                            Text(
                              labels[i],
                              style: ShellSpaceTheme.bodySm.copyWith(
                                fontWeight: FontWeight.w600,
                                color: i == selected
                                    ? ShellSpaceTheme.textPrimary
                                    : ShellSpaceTheme.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }
}

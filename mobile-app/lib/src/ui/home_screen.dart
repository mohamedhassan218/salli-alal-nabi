import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/hadith.dart';
import '../core/interval.dart';
import '../core/voice.dart';
import 'home_controller.dart';
import 'symbol.dart';
import 'theme.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.controller});
  final HomeController controller;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _field = TextEditingController();
  final _focus = FocusNode();
  double? _dragValue;

  HomeController get c => widget.controller;

  @override
  void initState() {
    super.initState();
    c.addListener(_sync);
    _focus.addListener(() {
      if (!_focus.hasFocus && mounted) _commit(parseInterval(_field.text));
    });
    _field.text = '${c.interval}';
  }

  @override
  void dispose() {
    c.removeListener(_sync);
    _field.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _sync() {
    if (!_focus.hasFocus) _field.text = '${c.interval}';
    if (mounted) setState(() {});
  }

  Future<void> _commit(int? minutes) async {
    final increased = await c.commitInterval(minutes);
    if (!mounted) return;
    if (!_focus.hasFocus) _field.text = '${c.interval}';
    if (increased) _showHadith();
  }

  /// Gentle gray toast; floating SnackBars never block the rest of the screen.
  void _showHadith() {
    const meta = TextStyle(color: Colors.white70, fontSize: 11, height: 1.5);
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        const SnackBar(
          key: Key('hadith-toast'),
          backgroundColor: AppColors.toast,
          behavior: SnackBarBehavior.floating,
          duration: Duration(seconds: 9),
          showCloseIcon: true,
          closeIconColor: Colors.white,
          content: Directionality(
            textDirection: TextDirection.rtl,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(Hadith.text, style: TextStyle(color: Colors.white, fontSize: 17, height: 1.6)),
                SizedBox(height: 4),
                Text(Hadith.grading, style: meta),
                Text(Hadith.attribution, style: meta),
                Directionality(
                  textDirection: TextDirection.ltr,
                  child: SelectableText(
                    Hadith.sourceUrl,
                    style: TextStyle(color: AppColors.toastLink, fontSize: 11),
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
    final shown = _dragValue?.round() ?? c.interval;
    return Scaffold(
      body: SafeArea(
        child: c.loading
            ? const Center(child: CircularProgressIndicator())
            : Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 480),
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(20, 28, 20, 24),
                    children: [
                      const _Identity(),
                      const SizedBox(height: 20),
                      _Card(
                        label: 'Reminder Interval',
                        children: [
                          Text('$shown',
                              key: const Key('interval-value'),
                              style: const TextStyle(
                                  fontSize: 48, fontWeight: FontWeight.w600, color: AppColors.primary)),
                          Text(unitLabel(shown), style: const TextStyle(color: AppColors.muted)),
                          const SizedBox(height: 8),
                          Slider(
                            key: const Key('interval-slider'),
                            min: minInterval.toDouble(),
                            max: maxInterval.toDouble(),
                            divisions: maxInterval - minInterval,
                            value: shown.toDouble(),
                            label: '$shown',
                            onChanged: (v) => setState(() => _dragValue = v),
                            onChangeEnd: (v) {
                              setState(() => _dragValue = null);
                              _commit(v.round());
                            },
                          ),
                          const Padding(
                            padding: EdgeInsets.symmetric(horizontal: 22),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [_Muted('$minInterval'), _Muted('$maxInterval')],
                            ),
                          ),
                          const SizedBox(height: 10),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const _Muted('Minutes'),
                              const SizedBox(width: 10),
                              SizedBox(
                                width: 92,
                                child: TextField(
                                  key: const Key('interval-input'),
                                  controller: _field,
                                  focusNode: _focus,
                                  textAlign: TextAlign.center,
                                  keyboardType: TextInputType.number,
                                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                                  textInputAction: TextInputAction.done,
                                  onSubmitted: (text) => _commit(parseInterval(text)),
                                  decoration: InputDecoration(
                                    isDense: true,
                                    filled: true,
                                    fillColor: AppColors.background,
                                    border: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(10),
                                      borderSide: const BorderSide(color: AppColors.divider),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(formatInterval(shown),
                              key: const Key('interval-text'),
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                          if (c.intervalError != null) ...[
                            const SizedBox(height: 6),
                            Text(c.intervalError!,
                                key: const Key('interval-error'),
                                textAlign: TextAlign.center,
                                style: const TextStyle(color: AppColors.error, fontSize: 13)),
                          ],
                        ],
                      ),
                      const SizedBox(height: 16),
                      _Card(
                        label: 'Voice Collection',
                        children: [
                          Text(formatRecordingCount(c.recordingCount),
                              key: const Key('voice-count'),
                              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500)),
                          const SizedBox(height: 14),
                          FilledButton(
                            key: const Key('add-mp3'),
                            onPressed: c.addMp3,
                            style: FilledButton.styleFrom(
                              backgroundColor: AppColors.primary,
                              minimumSize: const Size(160, 48),
                              shape: const StadiumBorder(),
                            ),
                            child: const Text('+ Add MP3',
                                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                          ),
                          const SizedBox(height: 12),
                          const _Muted('Default voices + your own. Your recordings stay on this device.',
                              center: true),
                          if (c.voiceMessage != null) ...[
                            const SizedBox(height: 8),
                            Text(c.voiceMessage!,
                                key: const Key('voice-message'),
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                    fontSize: 13,
                                    color: c.voiceMessageIsError ? AppColors.error : AppColors.primary)),
                          ],
                        ],
                      ),
                      const SizedBox(height: 20),
                      _Status(active: c.active, note: c.platformNote),
                    ],
                  ),
                ),
              ),
      ),
    );
  }
}

class _Identity extends StatelessWidget {
  const _Identity();

  @override
  Widget build(BuildContext context) {
    return const Column(
      children: [
        AppSymbol(),
        SizedBox(height: 10),
        Text('Salli Alal Nabi', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
        SizedBox(height: 6),
        Text(
          'A gentle reminder to send prayers upon the Prophet\u00A0ﷺ.',
          textAlign: TextAlign.center,
          style: TextStyle(color: AppColors.muted, fontSize: 15, height: 1.4),
        ),
      ],
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.label, required this.children});
  final String label;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        children: [
          Text(label.toUpperCase(),
              style: const TextStyle(
                  fontSize: 12, fontWeight: FontWeight.w700, letterSpacing: 1.6, color: AppColors.muted)),
          const SizedBox(height: 10),
          ...children,
        ],
      ),
    );
  }
}

class _Status extends StatelessWidget {
  const _Status({required this.active, this.note});
  final bool active;
  final String? note;

  @override
  Widget build(BuildContext context) {
    final color = active ? AppColors.primary : AppColors.muted;
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(width: 9, height: 9, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
            const SizedBox(width: 8),
            Text(active ? 'Active' : 'Inactive',
                key: const Key('status-text'),
                style: TextStyle(color: color, fontWeight: FontWeight.w600, fontSize: 15)),
          ],
        ),
        if (note != null) ...[
          const SizedBox(height: 6),
          _Muted(note!, center: true),
        ],
      ],
    );
  }
}

class _Muted extends StatelessWidget {
  const _Muted(this.text, {this.center = false});
  final String text;
  final bool center;

  @override
  Widget build(BuildContext context) => Text(text,
      textAlign: center ? TextAlign.center : null,
      style: const TextStyle(color: AppColors.muted, fontSize: 13));
}

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:shellspace/services/platform_bridge.dart';
import 'package:shellspace/state/app_state.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const channel = MethodChannel('com.shellspace/core');

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    ShellSpacePlatform.init();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (call) async {
      switch (call.method) {
        case 'getRuntimeStatus':
          return <String, dynamic>{
            'isBootstrapped': true,
            'isRunning': false,
            'hasRoot': false,
            'distro': 'termux-native',
            'installedDE': 'xfce4',
          };
        case 'getOptionalApps':
          return <String, bool>{'proot_debian': false};
        case 'getDeviceInfo':
          return <String, dynamic>{
            'brand': 'TestPhone',
            'model': 'ARM64',
            'availableStorageMB': 8192,
          };
        case 'getAppVersion':
          return <String, dynamic>{'versionName': '1.3.1', 'versionCode': 6};
        case 'setDisplayConfig':
          return true;
        case 'installNativePackage':
          return true;
        case 'installOptionalApp':
          return true;
        default:
          return null;
      }
    });
  });

  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, null);
  });

  test('initialize populates runtime status and device info', () async {
    final state = AppState();
    await state.initialize();

    expect(state.isBootstrapped, isTrue);
    expect(state.isSetupComplete, isTrue);
    expect(state.installedDE, equals('xfce4'));
    expect(state.deviceInfo['brand'], equals('TestPhone'));
  });

  test('installPackage records result and preserves error status on negative progress', () async {
    final state = AppState();
    await state.initialize();

    final future = state.installPackage('firefox', displayName: 'Firefox');
    ShellSpacePlatform.onPackageOperationProgress?.call(-1.0, 'Operation already running');
    expect(state.packageProgress, equals(0.0));
    expect(state.packageStatus, equals('Operation already running'));

    final ok = await future;
    expect(ok, isTrue);
    expect(state.activePackage, isNull);
    expect(state.lastPackageResult?.ok, isTrue);
    expect(state.lastPackageResult?.displayName, equals('Firefox'));
  });

  test('installOptionalApp clears active state after completion', () async {
    final state = AppState();
    await state.initialize();

    final ok = await state.installOptionalApp('proot_debian');
    expect(ok, isTrue);
    expect(state.installingOptionalApp, isNull);
  });

  test('setSelectedDE, setSelectedDistro, and setDisplayPreset update state', () async {
    final state = AppState();
    await state.initialize();

    state.setSelectedDE('lxqt');
    state.setSelectedDistro('kali');
    await state.setDisplayPreset('exact_1080p');

    expect(state.selectedDE, equals('lxqt'));
    expect(state.selectedDistro, equals('kali'));
    expect(state.displayPreset, equals('exact_1080p'));
    expect(state.displayPresetLabel, equals('1080p HD (1920×1080)'));
  });
}

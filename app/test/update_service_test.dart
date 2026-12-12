import 'package:flutter_test/flutter_test.dart';
import 'package:shellspace/services/update_service.dart';

void main() {
  group('UpdateService.isNewer', () {
    test('detects newer major, minor, and patch versions', () {
      expect(UpdateService.isNewer('v2.0.0', '1.3.1'), isTrue);
      expect(UpdateService.isNewer('1.4.0', '1.3.1'), isTrue);
      expect(UpdateService.isNewer('v1.3.2', '1.3.1'), isTrue);
    });

    test('ignores build metadata and prerelease suffixes', () {
      expect(UpdateService.isNewer('v1.3.2+7', '1.3.1+6'), isTrue);
      expect(UpdateService.isNewer('v1.3.1-beta', '1.3.1+6'), isFalse);
    });

    test('returns false for equal or older versions', () {
      expect(UpdateService.isNewer('v1.3.1', '1.3.1'), isFalse);
      expect(UpdateService.isNewer('1.3.0', '1.3.1'), isFalse);
      expect(UpdateService.isNewer('0.9.9', '1.0.0'), isFalse);
    });
  });
}

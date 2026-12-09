/// <reference types="node" />

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vite-plus/test';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

// CocoaPods trunk is read-only, so newer OneSignalXCFramework versions can never be published there.
test('podspec keeps OneSignalXCFramework frozen at 5.8.1', () => {
  const podspecVersion = read('react-native-onesignal.podspec').match(
    /onesignal_xcframework_version = '([^']+)'/,
  )?.[1];

  expect(podspecVersion).toBe('5.8.1');
});

test('swiftpmConfig name matches the Package.swift product', () => {
  const { swiftpmConfig } = JSON.parse(read('package.json')) as {
    swiftpmConfig: { name: string };
  };

  expect(read('Package.swift')).toContain(`.library(name: "${swiftpmConfig.name}"`);
});

test.each([
  ['OneSignalInAppMessages', 'oneSignalDisableInAppMessages', 'ONESIGNAL_DISABLE_IN_APP_MESSAGES'],
  ['OneSignalLocation', 'oneSignalDisableLocation', 'ONESIGNAL_DISABLE_LOCATION'],
])('Package.swift links %s only when %s is unset', (product, flag, envName) => {
  const packageSwift = read('Package.swift');

  expect(packageSwift.split(`.product(name: "${product}"`)).toHaveLength(2);
  expect(packageSwift).toContain(`let ${flag} = oneSignalEnvFlag("${envName}")`);
  expect(packageSwift).toMatch(
    new RegExp(
      `if !${flag} \\{\\s*oneSignalDependencies\\.append\\(\\.product\\(name: "${product}"`,
    ),
  );
});

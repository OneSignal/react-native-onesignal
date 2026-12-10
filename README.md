# <a href="https://onesignal.com"><img src="https://raw.githubusercontent.com/OneSignal/sdk-shared/main/assets/onesignal_logo_icon.png" alt="OneSignal" height="32" align="absmiddle"></a> OneSignal React Native SDK

[![npm version](https://img.shields.io/npm/v/react-native-onesignal.svg)](https://www.npmjs.com/package/react-native-onesignal) [![npm downloads](https://img.shields.io/npm/dm/react-native-onesignal.svg)](https://www.npmjs.com/package/react-native-onesignal)

The [React Native](https://reactnative.dev/) SDK for [OneSignal](https://onesignal.com/), providing push notifications, in-app messaging, live activities, and more.

## Install

```bash
npm install react-native-onesignal
```

See the [Setup Guide](https://documentation.onesignal.com/docs/react-native-sdk-setup) for credentials and native project configuration. Expo apps also need [`onesignal-expo-plugin`](https://github.com/OneSignal/onesignal-expo-plugin).

Requires React Native `0.79` or newer. Apps on React Native `0.76`–`0.78` (including Expo SDK 52) should stay on `5.3.x`, because `5.4.x` and later register the TurboModule through `codegenConfig.ios.modulesProvider`, which those versions lack.

### iOS: Swift Package Manager recommended

CocoaPods trunk became read-only on December 2, 2026, so new OneSignal iOS SDK versions are published only through Swift Package Manager. CocoaPods installs still work but stay on OneSignal iOS SDK `5.8.1` and will not receive iOS fixes or features. CocoaPods support will be removed in the next major release. Expo apps build with CocoaPods, so they stay on `5.8.1` for now.

In React Native `0.87` and later, this package is the Swift package `ReactNativeOneSignal`, which brings in `OneSignal-XCFramework`. To migrate an existing CocoaPods app:

1. Upgrade to React Native `0.87` or newer.
2. From the app root, run `npx react-native spm add --deintegrate`. It runs `pod deintegrate`, removes the React Native lines from the `Podfile`, and adds the Swift packages.
   - If nothing else needs CocoaPods, delete the `Podfile`, `Podfile.lock` and `.xcworkspace`, and open the `.xcodeproj` from then on.
   - Otherwise, remove every `OneSignalXCFramework` pod from the `Podfile`, run `pod install` in `ios/`, and keep opening the `.xcworkspace`. Do not add the React Native lines back.
3. If you have a Notification Service Extension or Live Activity widget, add the `https://github.com/OneSignal/OneSignal-XCFramework` package in Xcode with the rule **Up to Next Major Version** from `5.8.1`: `OneSignalExtension` for the extension and `OneSignalFramework` for the widget. React Native's autolinker does not manage these targets.

Run `npx react-native spm update` after later installs or upgrades.

With pnpm, SwiftPM Release builds can fail with `hermesc: No such file or directory`, because React Native looks for `hermes-compiler` at the top level of `node_modules`. Hoist it in `pnpm-workspace.yaml` (or with `public-hoist-pattern[]=hermes-compiler` in `.npmrc` on pnpm 9 and earlier), then reinstall:

```yaml
publicHoistPattern:
  - hermes-compiler
```

## Excluding optional native modules

If your app does not use `OneSignal.Location` or `OneSignal.InAppMessages`, you can exclude those native OneSignal modules from iOS and Android builds.

| Environment variable                | Gradle property                  | Excludes               | Behavior when excluded                                                                                  |
| ----------------------------------- | -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `ONESIGNAL_DISABLE_LOCATION`        | `onesignal.disableLocation`      | Location module        | `OneSignal.Location` calls are ignored and `isShared()` resolves `false`.                               |
| `ONESIGNAL_DISABLE_IN_APP_MESSAGES` | `onesignal.disableInAppMessages` | In-app messages module | `OneSignal.InAppMessages` calls are ignored, no in-app messages display, `getPaused()` resolves `true`. |

Set the variable to `true` in the environment before resolving or building native dependencies. The value is case-insensitive, and `1` is also accepted. The variables can be combined. On Android, you can instead persist the Gradle property in `android/gradle.properties`.

```bash
ONESIGNAL_DISABLE_LOCATION=true pod install               # iOS, from ios/
ONESIGNAL_DISABLE_LOCATION=true ./gradlew assembleDebug   # Android, from android/
```

In GitHub Actions, set them once at the job or step level so CocoaPods, Swift Package Manager, and Gradle builds inherit them:

```yaml
env:
  ONESIGNAL_DISABLE_LOCATION: true
  ONESIGNAL_DISABLE_IN_APP_MESSAGES: true
```

### Applying the change

The environment variables are read when native dependencies are resolved. If you change a variable in an existing project, clear the relevant cache and re-resolve in a shell where the variable is exported.

> [!IMPORTANT]
> When using Xcode or Android Studio, launch the IDE from a terminal that has the variables exported. An IDE launched from the Dock/Finder does not inherit variables set only in your shell profile.

CocoaPods:

```bash
cd ios
pod deintegrate
rm -rf Pods Podfile.lock
ONESIGNAL_DISABLE_LOCATION=true pod install
```

Swift Package Manager: export the variables in the shell that runs `npx react-native spm update` and `xcodebuild` (or launches Xcode), then use **File -> Packages -> Reset Package Caches** in Xcode.

Android Gradle re-reads the variables on each configuration, so a clean build is enough.

On CI, key any CocoaPods, SwiftPM, DerivedData, or Gradle caches on the values of these variables so a restored cache does not resurrect an excluded module.

## Usage

```ts
import { OneSignal } from 'react-native-onesignal';

OneSignal.initialize('YOUR_ONESIGNAL_APP_ID');
OneSignal.Notifications.requestPermission(true);
```

See [`examples/demo`](examples/demo) for a full working example.

## API

See the [Client SDK Reference](https://documentation.onesignal.com/docs/sdk-reference) for all available methods.

## Support

- Change log: [releases](https://github.com/OneSignal/react-native-onesignal/releases)
- SDK bugs and feature requests: [GitHub issues](https://github.com/OneSignal/react-native-onesignal/issues)
- Account issues: contact support from the [OneSignal dashboard](https://onesignal.com)

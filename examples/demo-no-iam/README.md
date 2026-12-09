# OneSignal No-IAM Demo

This lightweight runnable example shows the native build flag for apps that use OneSignal push, but do not use `OneSignal.InAppMessages`.

Run it with:

```sh
vp run ios
vp run android
```

## Setup

The demo uses a shared OneSignal app (`1154c350-e715-4b71-a58b-1b84b6745baa`) by default, with bundle ID and Android package `com.onesignal.example`. To use your own app, copy `.env.example` to `.env` and set `ONESIGNAL_APP_ID`:

```sh
cp .env.example .env
```

Both platforms exclude the native in-app messages module by setting the
`ONESIGNAL_DISABLE_IN_APP_MESSAGES=true` environment variable when dependencies are
resolved.

## iOS

iOS builds with React Native's Swift Package Manager mode; there is no `pod install`. Swift Package Manager reads `ONESIGNAL_DISABLE_IN_APP_MESSAGES` when Xcode or `xcodebuild` resolves the SDK's `Package.swift`, not during `react-native spm update`. The `ios` script in `package.json` exports it for the build:

```sh
ONESIGNAL_DISABLE_IN_APP_MESSAGES=true bash ../run-ios.sh
```

When building from Xcode, launch it from a terminal that exports `ONESIGNAL_DISABLE_IN_APP_MESSAGES=true`, then reset package caches (File > Packages > Reset Package Caches) so a previously resolved graph does not keep `OneSignalInAppMessages`. Set it the same way for a raw `xcodebuild` invocation.

## Android

The `android` script in `package.json` exports the variable so Gradle resolves
OneSignal without the in-app messages module:

```sh
ONESIGNAL_DISABLE_IN_APP_MESSAGES=true bash ../run-android.sh
```

If you build Android another way (Android Studio, a raw `./gradlew` invocation),
set `ONESIGNAL_DISABLE_IN_APP_MESSAGES=true` in that environment too.

## App Code

`App.tsx` initializes OneSignal, requests notification permission, and sends a test notification without calling `OneSignal.InAppMessages` during normal app flow. The test button calls the trigger, pause, and listener APIs to confirm they are ignored safely; `getPaused()` resolves `true`.

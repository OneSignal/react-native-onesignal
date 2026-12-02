# OneSignal No-Location Demo

This lightweight runnable example shows the native build flags for apps that use OneSignal push and in-app messaging, but do not use `OneSignal.Location`.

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

Both platforms exclude the native location module by setting the
`ONESIGNAL_DISABLE_LOCATION=true` environment variable when dependencies are
resolved.

## iOS

iOS builds with React Native's Swift Package Manager mode; there is no `pod install`. Swift Package Manager reads `ONESIGNAL_DISABLE_LOCATION` when Xcode or `xcodebuild` resolves the SDK's `Package.swift`, not during `react-native spm update`. The `ios` script in `package.json` exports it for the build:

```sh
ONESIGNAL_DISABLE_LOCATION=true bash ../run-ios.sh
```

When building from Xcode, launch it from a terminal that exports `ONESIGNAL_DISABLE_LOCATION=true`, then reset package caches (File > Packages > Reset Package Caches) so a previously resolved graph does not keep `OneSignalLocation`. Set it the same way for a raw `xcodebuild` invocation.

## Android

The `android` script in `package.json` exports the variable so Gradle resolves
OneSignal without the location module:

```sh
ONESIGNAL_DISABLE_LOCATION=true bash ../run-android.sh
```

If you build Android another way (Android Studio, a raw `./gradlew` invocation),
set `ONESIGNAL_DISABLE_LOCATION=true` in that environment too.

## App Code

`App.tsx` includes a button that calls `OneSignal.Location.requestPermission()`. With the native flags enabled, the build excludes the native OneSignal location module, so this call shows how the SDK behaves when location is unavailable.

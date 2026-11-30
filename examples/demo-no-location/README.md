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

iOS builds with React Native's Swift Package Manager mode; there is no `pod install`. The `ios` and `update:spm` scripts in `package.json` export the variable so Swift Package Manager resolves OneSignal without the `OneSignalLocation` product:

```sh
ONESIGNAL_DISABLE_LOCATION=true vp exec react-native spm update
```

If you build iOS another way (Xcode, a raw `xcodebuild` invocation), set `ONESIGNAL_DISABLE_LOCATION=true` in that environment too.

## Android

The `android` script in `package.json` exports the variable so Gradle resolves
OneSignal without the location module:

```sh
ONESIGNAL_DISABLE_LOCATION=true bash ../run-android.sh
```

If you build Android another way (Android Studio, a raw `./gradlew` invocation),
set `ONESIGNAL_DISABLE_LOCATION=true` in that environment too.

## App Code

`App.tsx` initializes OneSignal and requests notification permission without calling the `OneSignal.Location` namespace. With the native flags enabled, the build excludes the native OneSignal location module.

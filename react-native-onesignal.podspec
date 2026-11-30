# React Native's CLI only autolinks an iOS dependency that has a podspec, even in
# Swift Package Manager mode, which builds this package from Package.swift instead.
raise Pod::Informative, <<~MSG
  react-native-onesignal no longer supports CocoaPods. Use React Native 0.87 or newer in Swift Package Manager mode:
    npx react-native spm add --deintegrate
  See https://github.com/OneSignal/react-native-onesignal#swift-package-manager-ios
MSG

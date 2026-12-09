require 'json'
package_json = JSON.parse(File.read('package.json'))
# CocoaPods trunk is read-only, so newer OneSignalXCFramework versions ship only via SPM.
onesignal_xcframework_version = '5.8.1'
onesignal_disable_location_env = ENV['ONESIGNAL_DISABLE_LOCATION'].to_s.strip.downcase
onesignal_disable_location = ['true', '1'].include?(onesignal_disable_location_env)
onesignal_disable_iam_env = ENV['ONESIGNAL_DISABLE_IN_APP_MESSAGES'].to_s.strip.downcase
onesignal_disable_iam = ['true', '1'].include?(onesignal_disable_iam_env)

Pod::Spec.new do |s|
  s.name           = "react-native-onesignal"
  s.version        = package_json["version"]
  s.summary        = package_json["description"]
  s.homepage       = "https://github.com/OneSignal/react-native-onesignal"
  s.license        = package_json["license"]
  s.author         = { package_json["author"] => package_json["author"] }
  s.platform       = :ios, "15.1"
  s.source         = { :git => "#{package_json["repository"]["url"]}.git", :tag => "#{s.version}" }
  s.source_files   = 'ios/RCTOneSignal/*.{h,m,mm}'
  s.static_framework = true

  install_modules_dependencies(s)

  if onesignal_disable_location || onesignal_disable_iam
    s.dependency 'OneSignalXCFramework/OneSignal', onesignal_xcframework_version
    s.dependency 'OneSignalXCFramework/OneSignalInAppMessages', onesignal_xcframework_version unless onesignal_disable_iam
    s.dependency 'OneSignalXCFramework/OneSignalLocation', onesignal_xcframework_version unless onesignal_disable_location
  else
    s.dependency 'OneSignalXCFramework', onesignal_xcframework_version
  end
end

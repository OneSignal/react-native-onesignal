#import <OneSignalFramework/OneSignalFramework.h>

#import "RCTOneSignalExtensionService.h"

@implementation RCTOneSignalExtensionService

// forwards OneSignal notification extension requests
+ (void)didReceiveNotificationRequest:(UNNotificationRequest *)request
                          withContent:
                              (UNMutableNotificationContent *_Nullable)content {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
  [OneSignal didReceiveNotificationExtensionRequest:request
                     withMutableNotificationContent:content];
#pragma clang diagnostic pop
}

+ (void)didReceiveNotificationRequest:(UNNotificationRequest *)request
                          withContent:
                              (UNMutableNotificationContent *_Nullable)content
                   withContentHandler:
                       (void (^_Null_unspecified)(
                           UNNotificationContent *_Nonnull))contentHandler {
  [OneSignal didReceiveNotificationExtensionRequest:request
                     withMutableNotificationContent:content
                                 withContentHandler:contentHandler];
}

+ (void)serviceExtensionTimeWillExpireRequest:(UNNotificationRequest *)request
               withMutableNotificationContent:
                   (UNMutableNotificationContent *_Nullable)content {
  [OneSignal serviceExtensionTimeWillExpireRequest:request
                    withMutableNotificationContent:content];
}
@end

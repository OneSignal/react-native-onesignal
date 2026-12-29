#import <Foundation/Foundation.h>
#import <UserNotifications/UserNotifications.h>

__deprecated_msg("Import OneSignalExtension and call its methods directly.")
    @interface RCTOneSignalExtensionService : NSObject
+ (void)serviceExtensionTimeWillExpireRequest:
            (UNNotificationRequest *_Nonnull)request
               withMutableNotificationContent:
                   (UNMutableNotificationContent *_Nullable)content;
+ (void)didReceiveNotificationRequest:(UNNotificationRequest *_Nonnull)request
                          withContent:
                              (UNMutableNotificationContent *_Nullable)content;
+ (void)didReceiveNotificationRequest:(UNNotificationRequest *_Nonnull)request
                          withContent:
                              (UNMutableNotificationContent *_Nullable)content
                   withContentHandler:
                       (void (^_Null_unspecified)(
                           UNNotificationContent *_Nonnull))contentHandler;
@end

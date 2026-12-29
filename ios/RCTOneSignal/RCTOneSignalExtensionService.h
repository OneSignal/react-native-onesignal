#import <Foundation/Foundation.h>
#import <UserNotifications/UserNotifications.h>

@interface RCTOneSignalExtensionService : NSObject
+ (void)serviceExtensionTimeWillExpireRequest:
            (UNNotificationRequest *_Nonnull)request
               withMutableNotificationContent:
                   (UNMutableNotificationContent *_Nullable)content;
+ (void)didReceiveNotificationRequest:(UNNotificationRequest *_Nonnull)request
                          withContent:
                              (UNMutableNotificationContent *_Nullable)content
    __deprecated_msg("Use "
                     "didReceiveNotificationRequest:withContent:"
                     "withContentHandler: instead.");
+ (void)didReceiveNotificationRequest:(UNNotificationRequest *_Nonnull)request
                          withContent:
                              (UNMutableNotificationContent *_Nullable)content
                   withContentHandler:
                       (void (^_Null_unspecified)(
                           UNNotificationContent *_Nonnull))contentHandler;
@end

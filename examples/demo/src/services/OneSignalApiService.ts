import { ONESIGNAL_API_KEY, ONESIGNAL_ANDROID_CHANNEL_ID } from '@env';

import { describeLookup, type UserLookup } from '../hooks/userIdentity';
import { NotificationType } from '../models/NotificationType';
import { UserData, userDataFromJson } from '../models/UserData';
import { log } from './LogService';

const DEFAULT_ANDROID_CHANNEL_ID = 'b3b015d9-c050-4042-8548-dcc34aa44aa4';

function isTransientSendFailure(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const record = data as { id?: unknown; errors?: unknown; recipients?: unknown };
  const errors = record.errors;
  const hasErrors =
    (Array.isArray(errors) && errors.length > 0) ||
    (errors != null && typeof errors === 'object' && Object.keys(errors).length > 0);
  const missingId = typeof record.id !== 'string' || record.id.length === 0;
  const zeroRecipients = typeof record.recipients === 'number' && record.recipients === 0;
  return hasErrors || missingId || zeroRecipients;
}

class OneSignalApiService {
  private static _instance: OneSignalApiService;
  private _appId: string = '';

  static getInstance(): OneSignalApiService {
    if (!OneSignalApiService._instance) {
      OneSignalApiService._instance = new OneSignalApiService();
    }
    return OneSignalApiService._instance;
  }

  setAppId(appId: string): void {
    this._appId = appId;
  }

  getAppId(): string {
    return this._appId;
  }

  hasApiKey(): boolean {
    return !!ONESIGNAL_API_KEY?.trim();
  }

  async sendNotification(type: NotificationType, subscriptionId: string): Promise<boolean> {
    let headings: Record<string, string>;
    let contents: Record<string, string>;
    const extra: Record<string, unknown> = {
      android_group: 'demo-group',
    };

    switch (type) {
      case NotificationType.Simple:
        headings = { en: 'Simple Notification' };
        contents = { en: 'This is a simple push notification' };
        break;
      case NotificationType.WithImage:
        headings = { en: 'Image Notification' };
        contents = { en: 'This notification includes an image' };
        extra.big_picture =
          'https://media.onesignal.com/automated_push_templates/ratings_template.png';
        extra.ios_attachments = {
          image: 'https://media.onesignal.com/automated_push_templates/ratings_template.png',
        };
        break;
      case NotificationType.WithSound:
        headings = { en: 'Sound Notification' };
        contents = { en: 'This notification plays a custom sound' };
        extra.android_channel_id =
          ONESIGNAL_ANDROID_CHANNEL_ID?.trim() || DEFAULT_ANDROID_CHANNEL_ID;
        break;
      default:
        return false;
    }

    return this._postNotification(headings, contents, subscriptionId, extra);
  }

  async sendCustomNotification(
    title: string,
    body: string,
    subscriptionId: string,
  ): Promise<boolean> {
    return this._postNotification({ en: title }, { en: body }, subscriptionId, {});
  }

  private async _postNotification(
    headings: Record<string, string>,
    contents: Record<string, string>,
    subscriptionId: string,
    extra: Record<string, unknown>,
  ): Promise<boolean> {
    const body = {
      app_id: this._appId,
      include_subscription_ids: [subscriptionId],
      headings,
      contents,
      ...extra,
    };

    const maxAttempts = 3;

    // Retry while the OneSignal backend hasn't yet indexed the freshly
    // created subscription. The /notifications endpoint reports this race in
    // a few different shapes, all of which return HTTP 200:
    //   {"id":"...","recipients":0}                       (user just switched, push token not yet attached)
    //   {"id":"...","errors":{"invalid_player_ids":[...]}}
    //   {"id":"","errors":["All included players are not subscribed"]}
    //   {"id":"","errors":[...]}
    // Treat any 200 response with no real id, populated errors, or recipients=0 as transient.
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetch('https://onesignal.com/api/v1/notifications', {
          method: 'POST',
          headers: {
            Accept: 'application/vnd.onesignal.v1+json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });

        if (!response.ok) {
          const text = await response.text();
          console.error(`Send notification failed: ${text}`);
          return false;
        }

        const data = await response.json();
        if (data === null || typeof data !== 'object' || Array.isArray(data)) {
          console.error('Send notification failed: invalid response');
          return false;
        }
        if (isTransientSendFailure(data)) {
          if (attempt < maxAttempts) {
            await new Promise<void>((resolve) => setTimeout(() => resolve(), 3_000 * attempt));
            continue;
          }
          console.error(`Send notification failed: ${JSON.stringify(data)}`);
          return false;
        }

        return true;
      } catch (err) {
        console.error(`Send notification error: ${String(err)}`);
        return false;
      }
    }

    return false;
  }

  async updateLiveActivity(
    activityId: string,
    event: 'update' | 'end',
    eventUpdates: Record<string, unknown> = {},
  ): Promise<boolean> {
    try {
      const url = `https://api.onesignal.com/apps/${this._appId}/live_activities/${activityId}/notifications`;
      const payload: Record<string, unknown> = {
        event,
        event_updates: eventUpdates,
        name: event === 'end' ? 'End Live Activity' : 'Live Activity Update',
        priority: 10,
      };

      if (event === 'end') {
        payload.dismissal_date = Math.floor(Date.now() / 1000);
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Key ${ONESIGNAL_API_KEY}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error(`${event} live activity failed: ${text}`);
        return false;
      }

      return true;
    } catch (err) {
      console.error(`${event} live activity error: ${String(err)}`);
      return false;
    }
  }

  /** A JWT selects the signed external_id lookup that Identity Verification apps require. */
  async fetchUser(lookup: UserLookup): Promise<UserData | null> {
    try {
      const base = `https://api.onesignal.com/apps/${this._appId}/users/by`;
      const { url, headers } =
        'jwt' in lookup
          ? {
              url: `${base}/external_id/${encodeURIComponent(lookup.externalId)}`,
              headers: { Authorization: `Bearer ${lookup.jwt}` },
            }
          : { url: `${base}/onesignal_id/${lookup.onesignalId}`, headers: {} };
      const response = await fetch(url, { headers });
      if (response.status === 404 && 'jwt' in lookup) {
        // Create User is still held; the user change listener fetches once it lands.
        log.info(`Fetch user by ${describeLookup(lookup)}: not created yet`);
        return null;
      }
      if (!response.ok) {
        log.error(`Fetch user by ${describeLookup(lookup)} failed: ${response.status}`);
        return null;
      }
      const json = (await response.json()) as Record<string, unknown>;
      return userDataFromJson(json);
    } catch (err) {
      log.error(`Fetch user by ${describeLookup(lookup)} error: ${String(err)}`);
      return null;
    }
  }
}

export default OneSignalApiService;

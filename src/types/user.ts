import type { EventListenerMap } from '../events/EventManager';

export interface UserState {
  externalId?: string;
  onesignalId?: string;
}

export interface UserChangedState {
  current: UserState;
}

export interface UserJwtInvalidatedEvent {
  externalId: string;
}

export type UserListeners =
  | ['change', EventListenerMap['OneSignal-userStateChanged']]
  | ['userJwtInvalidated', EventListenerMap['OneSignal-userJwtInvalidated']];

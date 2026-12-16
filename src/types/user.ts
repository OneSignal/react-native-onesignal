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

export interface UserEventTypeMap {
  change: UserChangedState;
  userJwtInvalidated: UserJwtInvalidatedEvent;
}

export type UserEventName = keyof UserEventTypeMap;

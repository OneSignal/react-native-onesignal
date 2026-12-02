import React from 'react';
import { View } from 'react-native';

import { AppTheme } from '../../theme';
import ActionButton from '../ActionButton';
import CardKvRow from '../CardKvRow';
import SectionCard from '../SectionCard';
import ToggleRow from '../ToggleRow';

interface Props {
  pushSubscriptionId: string | undefined;
  pushSubscriptionToken: string | undefined;
  isPushEnabled: boolean;
  hasNotificationPermission: boolean;
  onSetPushEnabled: (value: boolean) => void;
  onPromptPush: () => void;
  onInfoTap?: () => void;
}

export default function PushSection({
  pushSubscriptionId,
  pushSubscriptionToken,
  isPushEnabled,
  hasNotificationPermission,
  onSetPushEnabled,
  onPromptPush,
  onInfoTap,
}: Props) {
  const isSubscribed = isPushEnabled && hasNotificationPermission && !!pushSubscriptionToken;

  return (
    <SectionCard title="Push" onInfoTap={onInfoTap} sectionKey="push">
      <View style={AppTheme.card}>
        <CardKvRow
          label="Push ID"
          value={pushSubscriptionId}
          valueTestID="push_id_value"
          copyable
        />
        <View style={AppTheme.divider} />
        <CardKvRow
          label="Status"
          value={isSubscribed ? 'Subscribed' : 'Unsubscribed'}
          valueTestID="push_subscription_status"
        />
        <View style={AppTheme.divider} />
        <ToggleRow
          label="Opted In"
          value={isPushEnabled}
          onValueChange={onSetPushEnabled}
          disabled={!hasNotificationPermission}
          testID="push_enabled_toggle"
        />
      </View>
      {!hasNotificationPermission && (
        <ActionButton label="Prompt Push" onPress={onPromptPush} testID="prompt_push_button" />
      )}
    </SectionCard>
  );
}

import React, { useState } from 'react';

import { NotificationType } from '../../models/NotificationType';
import ActionButton from '../ActionButton';
import ButtonGrid from '../ButtonGrid';
import CustomNotificationModal from '../modals/CustomNotificationModal';
import SectionCard from '../SectionCard';

interface Props {
  onSendNotification: (type: NotificationType) => void;
  onSendCustomNotification: (title: string, body: string) => void;
  onClearAll: () => void;
  onInfoTap?: () => void;
}

export default function SendPushSection({
  onSendNotification,
  onSendCustomNotification,
  onClearAll,
  onInfoTap,
}: Props) {
  const [customOpen, setCustomOpen] = useState(false);

  return (
    <SectionCard title="Send Push Notification" onInfoTap={onInfoTap} sectionKey="send_push">
      <ButtonGrid>
        <ActionButton
          label="Simple"
          onPress={() => onSendNotification(NotificationType.Simple)}
          testID="send_simple_button"
        />
        <ActionButton
          label="With Image"
          onPress={() => onSendNotification(NotificationType.WithImage)}
          testID="send_image_button"
        />
        <ActionButton
          label="With Sound"
          variant="secondary"
          onPress={() => onSendNotification(NotificationType.WithSound)}
          testID="send_sound_button"
        />
        <ActionButton
          label="Custom"
          variant="secondary"
          onPress={() => setCustomOpen(true)}
          testID="send_custom_button"
        />
        <ActionButton
          label="Clear All"
          variant="secondary"
          onPress={onClearAll}
          testID="clear_all_button"
        />
      </ButtonGrid>
      <CustomNotificationModal
        visible={customOpen}
        onConfirm={(title, body) => {
          onSendCustomNotification(title, body);
          setCustomOpen(false);
        }}
        onClose={() => setCustomOpen(false)}
      />
    </SectionCard>
  );
}

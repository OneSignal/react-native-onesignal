import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { AppColors, AppTextStyles } from '../../theme';
import Dialog, { DialogInput, cancelAction } from './Dialog';

interface Props {
  visible: boolean;
  onConfirm: (name: string, properties?: Record<string, unknown>) => void;
  onClose: () => void;
}

function parseProperties(text: string): { error: string; properties?: Record<string, unknown> } {
  if (!text.trim()) {
    return { error: '' };
  }
  try {
    const properties = JSON.parse(text);
    if (properties === null || typeof properties !== 'object' || Array.isArray(properties)) {
      return { error: 'Properties must be a JSON object' };
    }
    return { error: '', properties };
  } catch {
    return { error: 'Invalid JSON format' };
  }
}

export default function TrackEventModal({ visible, onConfirm, onClose }: Props) {
  const [name, setName] = useState('');
  const [propertiesText, setPropertiesText] = useState('');

  const { error, properties } = parseProperties(propertiesText);
  const canSubmit = !!name.trim() && !error;

  const handleClose = () => {
    setName('');
    setPropertiesText('');
    onClose();
  };

  const handleConfirm = () => {
    if (!canSubmit) {
      return;
    }
    onConfirm(name.trim(), properties);
    handleClose();
  };

  return (
    <Dialog
      visible={visible}
      title="Custom Event"
      onClose={handleClose}
      actions={[
        cancelAction(handleClose),
        {
          label: 'Track',
          onPress: handleConfirm,
          disabled: !canSubmit,
          testID: 'event_track_button',
        },
      ]}
    >
      <DialogInput
        placeholder="Event Name"
        value={name}
        onChangeText={setName}
        autoFocus
        testID="event_name_input"
      />
      <DialogInput
        placeholder="Properties (optional, JSON)"
        value={propertiesText}
        onChangeText={setPropertiesText}
        multiline
        testID="event_properties_input"
      />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  errorText: { ...AppTextStyles.bodySmall, color: AppColors.osPrimary },
});

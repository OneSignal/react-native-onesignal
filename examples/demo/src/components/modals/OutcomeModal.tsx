import React, { useState } from 'react';
import { View } from 'react-native';

import Dialog, { ChoiceRow, DialogInput, cancelAction } from './Dialog';

type OutcomeType = 'normal' | 'unique' | 'withValue';

const OUTCOME_TYPES: { type: OutcomeType; label: string; testID: string }[] = [
  { type: 'normal', label: 'Normal Outcome', testID: 'outcome_type_normal_radio' },
  { type: 'unique', label: 'Unique Outcome', testID: 'outcome_type_unique_radio' },
  { type: 'withValue', label: 'Outcome with Value', testID: 'outcome_type_value_radio' },
];

interface Props {
  visible: boolean;
  onSendNormal: (name: string) => void;
  onSendUnique: (name: string) => void;
  onSendWithValue: (name: string, value: number) => void;
  onClose: () => void;
}

export default function OutcomeModal({
  visible,
  onSendNormal,
  onSendUnique,
  onSendWithValue,
  onClose,
}: Props) {
  const [outcomeType, setOutcomeType] = useState<OutcomeType>('normal');
  const [name, setName] = useState('');
  const [value, setValue] = useState('');

  const numericValue = Number(value);
  const canSubmit =
    !!name.trim() &&
    (outcomeType !== 'withValue' || (!!value.trim() && Number.isFinite(numericValue)));

  const handleClose = () => {
    setName('');
    setValue('');
    setOutcomeType('normal');
    onClose();
  };

  const handleSend = () => {
    if (!canSubmit) {
      return;
    }
    switch (outcomeType) {
      case 'normal':
        onSendNormal(name.trim());
        break;
      case 'unique':
        onSendUnique(name.trim());
        break;
      case 'withValue':
        onSendWithValue(name.trim(), numericValue);
        break;
    }
    handleClose();
  };

  return (
    <Dialog
      visible={visible}
      title="Send Outcome"
      onClose={handleClose}
      actions={[
        cancelAction(handleClose),
        {
          label: 'Send',
          onPress: handleSend,
          disabled: !canSubmit,
          testID: 'outcome_send_button',
        },
      ]}
    >
      <View>
        {OUTCOME_TYPES.map(({ type, label, testID }) => (
          <ChoiceRow
            key={type}
            kind="radio"
            label={label}
            selected={outcomeType === type}
            onPress={() => setOutcomeType(type)}
            testID={testID}
          />
        ))}
      </View>
      <DialogInput
        placeholder="Name"
        value={name}
        onChangeText={setName}
        autoFocus
        testID="outcome_name_input"
      />
      {outcomeType === 'withValue' && (
        <DialogInput
          placeholder="Value"
          value={value}
          onChangeText={setValue}
          keyboardType="numeric"
          testID="outcome_value_input"
        />
      )}
    </Dialog>
  );
}

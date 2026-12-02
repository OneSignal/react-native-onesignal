import React, { useState } from 'react';

import Dialog, { DialogInput, cancelAction } from './Dialog';

interface Props {
  visible: boolean;
  title: string;
  placeholder: string;
  onConfirm: (value: string) => void;
  onClose: () => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  confirmLabel?: string;
  testID?: string;
}

export default function SingleInputModal({
  visible,
  title,
  placeholder,
  onConfirm,
  onClose,
  keyboardType = 'default',
  confirmLabel = 'Add',
  testID,
}: Props) {
  const [value, setValue] = useState('');

  const handleClose = () => {
    setValue('');
    onClose();
  };

  const handleConfirm = () => {
    if (!value.trim()) {
      return;
    }
    onConfirm(value.trim());
    handleClose();
  };

  return (
    <Dialog
      visible={visible}
      title={title}
      onClose={handleClose}
      actions={[
        cancelAction(handleClose),
        {
          label: confirmLabel,
          onPress: handleConfirm,
          disabled: !value.trim(),
          testID: 'singleinput_confirm_button',
        },
      ]}
    >
      <DialogInput
        placeholder={placeholder}
        value={value}
        onChangeText={setValue}
        keyboardType={keyboardType}
        autoFocus
        testID={testID}
      />
    </Dialog>
  );
}

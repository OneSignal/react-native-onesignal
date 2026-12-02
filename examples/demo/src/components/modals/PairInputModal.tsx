import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Dialog, { DialogInput, cancelAction } from './Dialog';

interface Props {
  visible: boolean;
  title: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  onConfirm: (key: string, value: string) => void;
  onClose: () => void;
  keyTestID?: string;
  valueTestID?: string;
}

export default function PairInputModal({
  visible,
  title,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
  onConfirm,
  onClose,
  keyTestID,
  valueTestID,
}: Props) {
  const [keyValue, setKeyValue] = useState('');
  const [val, setVal] = useState('');

  const canSubmit = !!keyValue.trim() && !!val.trim();

  const handleClose = () => {
    setKeyValue('');
    setVal('');
    onClose();
  };

  const handleConfirm = () => {
    if (!canSubmit) {
      return;
    }
    onConfirm(keyValue.trim(), val.trim());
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
          label: 'Add',
          onPress: handleConfirm,
          disabled: !canSubmit,
          testID: 'singlepair_confirm_button',
        },
      ]}
    >
      <View style={styles.row}>
        <DialogInput
          style={styles.half}
          placeholder={keyPlaceholder}
          value={keyValue}
          onChangeText={setKeyValue}
          autoFocus
          testID={keyTestID}
        />
        <DialogInput
          style={styles.half}
          placeholder={valuePlaceholder}
          value={val}
          onChangeText={setVal}
          testID={valueTestID}
        />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
});

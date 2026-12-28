import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@react-native-vector-icons/material-icons/static';

import { AppColors, font } from '../../theme';
import Dialog, { DialogInput, cancelAction } from './Dialog';

interface Row {
  id: number;
  key: string;
  value: string;
}

let nextId = 0;
const makeRow = (): Row => ({ id: nextId++, key: '', value: '' });

interface Props {
  visible: boolean;
  title: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  onConfirm: (pairs: Record<string, string>) => void;
  onClose: () => void;
}

export default function MultiPairInputModal({
  visible,
  title,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
  onConfirm,
  onClose,
}: Props) {
  const [rows, setRows] = useState<Row[]>(() => [makeRow()]);

  const allFilled = rows.every((r) => r.key.trim() && r.value.trim());

  const updateRow = useCallback((id: number, field: 'key' | 'value', text: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: text } : r)));
  }, []);

  const handleClose = () => {
    setRows([makeRow()]);
    onClose();
  };

  const handleConfirm = () => {
    if (!allFilled) {
      return;
    }
    onConfirm(Object.fromEntries(rows.map((row) => [row.key.trim(), row.value.trim()])));
    handleClose();
  };

  return (
    <Dialog
      visible={visible}
      title={title}
      onClose={handleClose}
      scrollable
      actions={[
        cancelAction(handleClose),
        {
          label: 'Add All',
          onPress: handleConfirm,
          disabled: !allFilled,
          testID: 'multipair_confirm_button',
        },
      ]}
    >
      <View style={styles.rows}>
        {rows.map((row, idx) => (
          <React.Fragment key={row.id}>
            {idx > 0 && <View style={styles.divider} />}
            <View style={styles.row}>
              <DialogInput
                style={styles.half}
                placeholder={keyPlaceholder}
                value={row.key}
                onChangeText={(t) => updateRow(row.id, 'key', t)}
                autoFocus={idx === 0}
                testID={`multipair_key_${idx}`}
              />
              <DialogInput
                style={styles.half}
                placeholder={valuePlaceholder}
                value={row.value}
                onChangeText={(t) => updateRow(row.id, 'value', t)}
                testID={`multipair_value_${idx}`}
              />
              {rows.length > 1 && (
                <TouchableOpacity
                  onPress={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                  hitSlop={12}
                  accessibilityLabel="Remove row"
                >
                  <Icon name="close" size={20} color={AppColors.osGrey600} />
                </TouchableOpacity>
              )}
            </View>
          </React.Fragment>
        ))}
        <TouchableOpacity
          onPress={() => setRows((prev) => [...prev, makeRow()])}
          style={styles.addRowBtn}
          testID="multipair_add_row_button"
          accessibilityLabel="Add Row"
        >
          <Icon name="add" size={18} color={AppColors.osPrimary} />
          <Text style={styles.addRowText}>Add Row</Text>
        </TouchableOpacity>
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  half: { flex: 1 },
  divider: { height: 1, backgroundColor: AppColors.osDivider },
  addRowBtn: {
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addRowText: { ...font('medium'), color: AppColors.osPrimary, fontSize: 14 },
});

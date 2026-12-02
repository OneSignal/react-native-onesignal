import React, { useState } from 'react';

import Dialog, { ChoiceRow, cancelAction } from './Dialog';

interface Props {
  visible: boolean;
  title: string;
  items: [string, string][];
  onConfirm: (selectedKeys: string[]) => void;
  onClose: () => void;
}

export default function MultiSelectRemoveModal({
  visible,
  title,
  items,
  onConfirm,
  onClose,
}: Props) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const toggle = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleClose = () => {
    setSelected(new Set());
    onClose();
  };

  const handleConfirm = () => {
    onConfirm([...selected]);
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
          label: `Remove (${selected.size})`,
          onPress: handleConfirm,
          disabled: selected.size === 0,
          testID: 'multiselect_confirm_button',
        },
      ]}
    >
      {items.map(([key]) => (
        <ChoiceRow
          key={key}
          kind="checkbox"
          label={key}
          selected={selected.has(key)}
          onPress={() => toggle(key)}
          testID={`remove_checkbox_${key}`}
        />
      ))}
    </Dialog>
  );
}

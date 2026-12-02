import React, { useState } from 'react';

import Dialog, { DialogInput, cancelAction } from './Dialog';

interface Props {
  visible: boolean;
  onConfirm: (title: string, body: string) => void;
  onClose: () => void;
}

export default function CustomNotificationModal({ visible, onConfirm, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const canSubmit = !!title.trim() && !!body.trim();

  const handleClose = () => {
    setTitle('');
    setBody('');
    onClose();
  };

  const handleConfirm = () => {
    if (!canSubmit) {
      return;
    }
    onConfirm(title.trim(), body.trim());
    handleClose();
  };

  return (
    <Dialog
      visible={visible}
      title="Custom Notification"
      onClose={handleClose}
      actions={[
        cancelAction(handleClose),
        { label: 'Send', onPress: handleConfirm, disabled: !canSubmit },
      ]}
    >
      <DialogInput
        placeholder="Title"
        value={title}
        onChangeText={setTitle}
        autoFocus
        testID="custom_notification_title_input"
      />
      <DialogInput
        placeholder="Body"
        value={body}
        onChangeText={setBody}
        testID="custom_notification_body_input"
      />
    </Dialog>
  );
}

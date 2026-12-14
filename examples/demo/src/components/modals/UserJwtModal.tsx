import React, { useState } from 'react';

import Dialog, { DialogInput, cancelAction } from './Dialog';

interface Props {
  visible: boolean;
  title: string;
  confirmLabel: string;
  tokenPlaceholder: string;
  tokenRequired: boolean;
  initialExternalId?: string;
  onConfirm: (externalId: string, token: string | undefined) => void;
  onClose: () => void;
  externalIdTestID: string;
  tokenTestID: string;
  confirmTestID: string;
}

export default function UserJwtModal({
  visible,
  title,
  confirmLabel,
  tokenPlaceholder,
  tokenRequired,
  initialExternalId = '',
  onConfirm,
  onClose,
  externalIdTestID,
  tokenTestID,
  confirmTestID,
}: Props) {
  const [externalId, setExternalId] = useState(initialExternalId);
  const [token, setToken] = useState('');
  const [wasVisible, setWasVisible] = useState(visible);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setExternalId(initialExternalId);
      setToken('');
    }
  }

  const trimmedExternalId = externalId.trim();
  const trimmedToken = token.trim();
  const canSubmit = !!trimmedExternalId && (!tokenRequired || !!trimmedToken);

  const handleConfirm = () => {
    if (!canSubmit) return;
    onConfirm(trimmedExternalId, trimmedToken || undefined);
    onClose();
  };

  return (
    <Dialog
      visible={visible}
      title={title}
      onClose={onClose}
      actions={[
        cancelAction(onClose),
        {
          label: confirmLabel,
          onPress: handleConfirm,
          disabled: !canSubmit,
          testID: confirmTestID,
        },
      ]}
    >
      <DialogInput
        placeholder="External User Id"
        value={externalId}
        onChangeText={setExternalId}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={!initialExternalId}
        testID={externalIdTestID}
      />
      <DialogInput
        placeholder={tokenPlaceholder}
        value={token}
        onChangeText={setToken}
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        autoFocus={!!initialExternalId}
        testID={tokenTestID}
      />
    </Dialog>
  );
}

import React, { useState } from 'react';

import ActionButton from '../ActionButton';
import { CollapsibleSingleList } from '../ListWidgets';
import SingleInputModal from '../modals/SingleInputModal';
import SectionCard from '../SectionCard';

interface Props {
  smsNumbers: string[];
  loading?: boolean;
  onAdd: (sms: string) => void;
  onRemove: (sms: string) => void;
  onInfoTap?: () => void;
}

export default function SmsSection({
  smsNumbers,
  loading = false,
  onAdd,
  onRemove,
  onInfoTap,
}: Props) {
  const [addOpen, setAddOpen] = useState(false);

  return (
    <SectionCard title="SMS" onInfoTap={onInfoTap} sectionKey="sms">
      <CollapsibleSingleList
        items={smsNumbers}
        onDelete={onRemove}
        emptyMessage="No SMS added"
        loading={loading}
        sectionKey="sms"
      />
      <ActionButton label="Add SMS" onPress={() => setAddOpen(true)} testID="add_sms_button" />
      <SingleInputModal
        visible={addOpen}
        title="Add SMS"
        placeholder="Phone number"
        onConfirm={onAdd}
        onClose={() => setAddOpen(false)}
        keyboardType="phone-pad"
        testID="sms_input"
      />
    </SectionCard>
  );
}

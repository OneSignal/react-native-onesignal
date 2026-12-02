import React, { useState } from 'react';

import ActionButton from '../ActionButton';
import ButtonGrid from '../ButtonGrid';
import { PairList } from '../ListWidgets';
import MultiPairInputModal from '../modals/MultiPairInputModal';
import MultiSelectRemoveModal from '../modals/MultiSelectRemoveModal';
import PairInputModal from '../modals/PairInputModal';
import SectionCard from '../SectionCard';

interface Props {
  triggers: [string, string][];
  onAdd: (key: string, value: string) => void;
  onAddMultiple: (pairs: Record<string, string>) => void;
  onRemoveSelected: (keys: string[]) => void;
  onClearAll: () => void;
  onInfoTap?: () => void;
}

export default function TriggersSection({
  triggers,
  onAdd,
  onAddMultiple,
  onRemoveSelected,
  onClearAll,
  onInfoTap,
}: Props) {
  const [addOpen, setAddOpen] = useState(false);
  const [addMultipleOpen, setAddMultipleOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  return (
    <SectionCard title="Triggers" onInfoTap={onInfoTap} sectionKey="triggers">
      <PairList
        items={triggers}
        emptyMessage="No triggers added"
        onDelete={(key) => onRemoveSelected([key])}
        sectionKey="triggers"
      />
      <ButtonGrid>
        <ActionButton
          label="Add Trigger"
          onPress={() => setAddOpen(true)}
          testID="add_trigger_button"
        />
        <ActionButton
          label="Add Triggers"
          variant="secondary"
          onPress={() => setAddMultipleOpen(true)}
          testID="add_multiple_triggers_button"
        />
        {triggers.length > 0 && (
          <>
            <ActionButton
              label="Remove Triggers"
              onPress={() => setRemoveOpen(true)}
              variant="secondary"
              testID="remove_triggers_button"
            />
            <ActionButton
              label="Clear All"
              onPress={onClearAll}
              variant="secondary"
              testID="clear_triggers_button"
            />
          </>
        )}
      </ButtonGrid>
      <PairInputModal
        visible={addOpen}
        title="Add Trigger"
        onConfirm={onAdd}
        onClose={() => setAddOpen(false)}
        keyTestID="trigger_key_input"
        valueTestID="trigger_value_input"
      />
      <MultiPairInputModal
        visible={addMultipleOpen}
        title="Add Multiple Triggers"
        onConfirm={onAddMultiple}
        onClose={() => setAddMultipleOpen(false)}
      />
      <MultiSelectRemoveModal
        visible={removeOpen}
        title="Remove Triggers"
        items={triggers}
        onConfirm={onRemoveSelected}
        onClose={() => setRemoveOpen(false)}
      />
    </SectionCard>
  );
}

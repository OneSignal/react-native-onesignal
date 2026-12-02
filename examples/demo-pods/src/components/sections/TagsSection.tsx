import React, { useState } from 'react';

import ActionButton from '../ActionButton';
import ButtonGrid from '../ButtonGrid';
import { PairList } from '../ListWidgets';
import MultiPairInputModal from '../modals/MultiPairInputModal';
import MultiSelectRemoveModal from '../modals/MultiSelectRemoveModal';
import PairInputModal from '../modals/PairInputModal';
import SectionCard from '../SectionCard';

interface Props {
  tags: [string, string][];
  loading?: boolean;
  onAdd: (key: string, value: string) => void;
  onAddMultiple: (pairs: Record<string, string>) => void;
  onRemoveSelected: (keys: string[]) => void;
  onInfoTap?: () => void;
}

export default function TagsSection({
  tags,
  loading = false,
  onAdd,
  onAddMultiple,
  onRemoveSelected,
  onInfoTap,
}: Props) {
  const [addOpen, setAddOpen] = useState(false);
  const [addMultipleOpen, setAddMultipleOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  return (
    <SectionCard title="Tags" onInfoTap={onInfoTap} sectionKey="tags">
      <PairList
        items={tags}
        emptyMessage="No tags added"
        loading={loading}
        onDelete={(key) => onRemoveSelected([key])}
        sectionKey="tags"
      />
      <ButtonGrid>
        <ActionButton label="Add Tag" onPress={() => setAddOpen(true)} testID="add_tag_button" />
        <ActionButton
          label="Add Tags"
          variant="secondary"
          onPress={() => setAddMultipleOpen(true)}
          testID="add_multiple_tags_button"
        />
        {tags.length > 0 && (
          <ActionButton
            label="Remove Tags"
            onPress={() => setRemoveOpen(true)}
            variant="secondary"
            testID="remove_tags_button"
          />
        )}
      </ButtonGrid>
      <PairInputModal
        visible={addOpen}
        title="Add Tag"
        keyPlaceholder="Key"
        valuePlaceholder="Value"
        onConfirm={onAdd}
        onClose={() => setAddOpen(false)}
        keyTestID="tag_key_input"
        valueTestID="tag_value_input"
      />
      <MultiPairInputModal
        visible={addMultipleOpen}
        title="Add Multiple Tags"
        onConfirm={onAddMultiple}
        onClose={() => setAddMultipleOpen(false)}
      />
      <MultiSelectRemoveModal
        visible={removeOpen}
        title="Remove Tags"
        items={tags}
        onConfirm={onRemoveSelected}
        onClose={() => setRemoveOpen(false)}
      />
    </SectionCard>
  );
}

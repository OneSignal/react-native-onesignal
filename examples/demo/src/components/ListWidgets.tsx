import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@react-native-vector-icons/material-icons/static';

import { AppColors, AppTextStyles, AppTheme, font } from '../theme';

const REMOVE_ICON_SIZE = 16;
const MIN_TOUCH_TARGET = 48;

function RemoveButton({ onPress, testID }: { onPress: () => void; testID?: string }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.removeButton}
      accessibilityRole="button"
      accessibilityLabel="Remove"
      testID={testID}
    >
      <Icon name="close" size={REMOVE_ICON_SIZE} color={AppColors.osGrey600} />
    </TouchableOpacity>
  );
}

// 5 above and 1 below: the row above ends in descender space and the row below starts with
// ascender space, so this split reads as even.
function ListDivider() {
  return <View style={styles.divider} />;
}

interface PairItemProps {
  itemKey: string;
  itemValue: string;
  onDelete?: () => void;
  sectionKey?: string;
}

export function PairItem({ itemKey, itemValue, onDelete, sectionKey }: PairItemProps) {
  return (
    <View style={styles.row}>
      <View style={styles.content}>
        <Text
          style={AppTextStyles.rowLabel}
          numberOfLines={1}
          testID={sectionKey ? `${sectionKey}_pair_key_${itemKey}` : undefined}
        >
          {itemKey}
        </Text>
        <Text
          style={AppTextStyles.bodySmall}
          numberOfLines={1}
          testID={sectionKey ? `${sectionKey}_pair_value_${itemKey}` : undefined}
        >
          {itemValue}
        </Text>
      </View>
      {onDelete && (
        <RemoveButton
          onPress={onDelete}
          testID={sectionKey ? `${sectionKey}_remove_${itemKey}` : undefined}
        />
      )}
    </View>
  );
}

interface SingleItemProps {
  value: string;
  onDelete?: () => void;
  sectionKey?: string;
}

export function SingleItem({ value, onDelete, sectionKey }: SingleItemProps) {
  return (
    <View style={styles.row}>
      <Text
        style={[AppTextStyles.bodyMedium, styles.content]}
        numberOfLines={1}
        testID={sectionKey ? `${sectionKey}_value_${value}` : undefined}
      >
        {value}
      </Text>
      {onDelete && (
        <RemoveButton
          onPress={onDelete}
          testID={sectionKey ? `${sectionKey}_remove_${value}` : undefined}
        />
      )}
    </View>
  );
}

export function EmptyState({ message, testID }: { message: string; testID?: string }) {
  return (
    <View style={styles.stateSlot}>
      <Text style={styles.emptyText} testID={testID}>
        {message}
      </Text>
    </View>
  );
}

export function LoadingState({ testID }: { testID?: string }) {
  return (
    <View style={styles.stateSlot} testID={testID}>
      <ActivityIndicator size="small" color={AppColors.osPrimary} />
    </View>
  );
}

interface PairListProps {
  items: [string, string][];
  emptyMessage: string;
  loading?: boolean;
  onDelete?: (key: string) => void;
  sectionKey: string;
}

/** Stacked key/value list in a card, with the empty and loading states in the same slot. */
export function PairList({ items, emptyMessage, loading, onDelete, sectionKey }: PairListProps) {
  return (
    <View style={AppTheme.card}>
      {items.length === 0 ? (
        loading ? (
          <LoadingState testID={`${sectionKey}_loading`} />
        ) : (
          <EmptyState message={emptyMessage} testID={`${sectionKey}_empty`} />
        )
      ) : (
        items.map(([k, v], idx) => (
          <React.Fragment key={k}>
            {idx > 0 && <ListDivider />}
            <PairItem
              itemKey={k}
              itemValue={v}
              onDelete={onDelete ? () => onDelete(k) : undefined}
              sectionKey={sectionKey}
            />
          </React.Fragment>
        ))
      )}
    </View>
  );
}

const COLLAPSE_THRESHOLD = 5;

interface CollapsibleSingleListProps {
  items: string[];
  onDelete?: (value: string) => void;
  emptyMessage: string;
  loading?: boolean;
  sectionKey?: string;
}

export function CollapsibleSingleList({
  items,
  onDelete,
  emptyMessage,
  loading = false,
  sectionKey,
}: CollapsibleSingleListProps) {
  const [expanded, setExpanded] = useState(false);
  const showAll = expanded || items.length <= COLLAPSE_THRESHOLD;
  const displayItems = showAll ? items : items.slice(0, COLLAPSE_THRESHOLD);
  const hiddenCount = items.length - COLLAPSE_THRESHOLD;

  if (items.length === 0) {
    return (
      <View style={AppTheme.card}>
        {loading ? (
          <LoadingState testID={sectionKey ? `${sectionKey}_loading` : undefined} />
        ) : (
          <EmptyState
            message={emptyMessage}
            testID={sectionKey ? `${sectionKey}_empty` : undefined}
          />
        )}
      </View>
    );
  }

  return (
    <View style={AppTheme.card}>
      {displayItems.map((item, idx) => (
        <React.Fragment key={item}>
          {idx > 0 && <ListDivider />}
          <SingleItem
            value={item}
            onDelete={onDelete ? () => onDelete(item) : undefined}
            sectionKey={sectionKey}
          />
        </React.Fragment>
      ))}
      {!showAll && hiddenCount > 0 && (
        <TouchableOpacity onPress={() => setExpanded(true)}>
          <Text style={styles.moreText}>{hiddenCount} more</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// Negative margins shrink the 48 target's layout size to the 16 glyph so rows stay compact
// and the glyph lines up with the card edge.
const REMOVE_INSET = (MIN_TOUCH_TARGET - REMOVE_ICON_SIZE) / 2;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  content: {
    flex: 1,
  },
  removeButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    margin: -REMOVE_INSET,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.osDivider,
    marginTop: 5,
    marginBottom: 1,
  },
  stateSlot: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...AppTextStyles.bodySmall,
    color: AppColors.osGrey500,
  },
  moreText: {
    ...font('medium'),
    fontSize: 14,
    color: AppColors.osPrimary,
    paddingVertical: 4,
  },
});

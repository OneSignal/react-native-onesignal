import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from '@react-native-vector-icons/material-icons/static';

import { clearLogs, useLogs } from '../services/LogService';
import { AppColors, font } from '../theme';

export default function LogView() {
  const logs = useLogs();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [collapsed, setCollapsed] = useState(false);
  const scrollToEnd = () => scrollRef.current?.scrollToEnd({ animated: false });

  return (
    <View style={styles.container} testID="log_view">
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Logs</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{logs.length}</Text>
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={clearLogs}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Clear logs"
            testID="log_clear_button"
          >
            <Icon name="delete" size={14} color={AppColors.osLogMuted} />
          </Pressable>
          <Pressable
            onPress={() => setCollapsed((value) => !value)}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? 'Expand logs' : 'Collapse logs'}
            testID="log_toggle_button"
          >
            <Icon
              name={collapsed ? 'expand-more' : 'expand-less'}
              size={18}
              color={AppColors.osLogMuted}
            />
          </Pressable>
        </View>
      </View>
      {!collapsed && (
        <>
          <View style={styles.divider} />
          <ScrollView
            ref={scrollRef}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            onContentSizeChange={scrollToEnd}
            onLayout={scrollToEnd}
          >
            {logs.length === 0 ? (
              <Text style={[styles.entry, styles.muted]}>No logs yet</Text>
            ) : (
              logs.map((entry, index) => (
                <Text key={entry.id} style={styles.entry} testID={`log_entry_${index}`}>
                  <Text style={[styles.muted, styles.time]}>{entry.time}</Text> {entry.message}
                </Text>
              ))
            )}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const ENTRY_FONT_SIZE = 9;

const styles = StyleSheet.create({
  container: {
    backgroundColor: AppColors.osLogBackground,
  },
  header: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 8,
    backgroundColor: AppColors.osLogHeader,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    ...font('semibold'),
    color: AppColors.osLogText,
    fontSize: 13,
  },
  badge: {
    backgroundColor: AppColors.osLogBadge,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: {
    ...font('semibold'),
    color: AppColors.osLogMuted,
    fontSize: 10,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.osLogBorder,
  },
  body: {
    height: 100,
  },
  bodyContent: {
    paddingHorizontal: 16,
    paddingVertical: 3,
  },
  entry: {
    ...font(),
    color: AppColors.osLogText,
    fontSize: ENTRY_FONT_SIZE,
    lineHeight: ENTRY_FONT_SIZE * 1.5,
  },
  muted: {
    color: AppColors.osLogMuted,
  },
  time: {
    fontVariant: ['tabular-nums'],
  },
});

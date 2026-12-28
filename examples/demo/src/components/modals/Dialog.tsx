import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@react-native-vector-icons/material-icons/static';

import { AppColors, AppDialogStyles, AppInputProps, AppTextStyles, font } from '../../theme';

export interface DialogAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  cancel?: boolean;
  testID?: string;
}

interface DialogProps {
  visible: boolean;
  title: string;
  titleTestID?: string;
  onClose: () => void;
  actions: DialogAction[];
  /** Wrap the content in a ScrollView so long content keeps the actions on screen. */
  scrollable?: boolean;
  children: React.ReactNode;
}

/**
 * Top-anchored dialog. A dialog that moves while open desyncs XCUITest frame
 * reporting from the rendered layout; keyboard padding only shrinks the space
 * below, so the dialog stays put.
 */
export default function Dialog({
  visible,
  title,
  titleTestID,
  onClose,
  actions,
  scrollable,
  children,
}: DialogProps) {
  const insets = useSafeAreaInsets();
  const titleNode = (
    <Text style={AppDialogStyles.title} testID={titleTestID}>
      {title}
    </Text>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* KeyboardAvoidingView overwrites its own paddingBottom, so the insets live here. */}
        <View
          style={[
            AppDialogStyles.backdrop,
            { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
          <View style={AppDialogStyles.container}>
            {scrollable ? (
              <>
                <View style={[AppDialogStyles.content, styles.titleOnly]}>{titleNode}</View>
                <ScrollView
                  style={styles.scroll}
                  contentContainerStyle={styles.scrollContent}
                  keyboardShouldPersistTaps="handled"
                >
                  {children}
                </ScrollView>
              </>
            ) : (
              <View style={AppDialogStyles.content}>
                {titleNode}
                {children}
              </View>
            )}
            <View style={AppDialogStyles.actions}>
              {actions.map((action) => (
                <TouchableOpacity
                  key={action.label}
                  style={AppDialogStyles.actionBtn}
                  onPress={action.onPress}
                  disabled={action.disabled}
                  testID={action.testID}
                >
                  <Text
                    style={[
                      AppDialogStyles.actionText,
                      action.cancel && AppDialogStyles.actionTextCancel,
                      action.disabled && AppDialogStyles.actionTextDisabled,
                    ]}
                  >
                    {action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function cancelAction(onPress: () => void): DialogAction {
  return { label: 'Cancel', onPress, cancel: true };
}

const LINE_HEIGHT = 20;

/** Bordered dialog input; the 2px focus border trims the padding so nothing shifts. */
export function DialogInput({ multiline, style, onFocus, onBlur, ...props }: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...AppInputProps}
      placeholderTextColor={AppColors.osGrey500}
      {...props}
      multiline={multiline}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[styles.input, multiline && styles.multiline, focused && styles.inputFocused, style]}
    />
  );
}

interface ChoiceRowProps {
  kind: 'radio' | 'checkbox';
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

/** Radio or checkbox row: the control sits on the content edge and the whole row toggles it. */
export function ChoiceRow({ kind, label, selected, onPress, testID }: ChoiceRowProps) {
  return (
    <TouchableOpacity
      style={styles.choiceRow}
      onPress={onPress}
      testID={testID}
      accessibilityRole={kind}
      accessibilityState={{ checked: selected }}
    >
      {kind === 'radio' ? (
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
          {selected && <View style={styles.radioInner} />}
        </View>
      ) : (
        <Icon
          name={selected ? 'check-box' : 'check-box-outline-blank'}
          size={22}
          color={selected ? AppColors.osPrimary : AppColors.osGrey600}
        />
      )}
      <Text style={styles.choiceLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  titleOnly: { paddingBottom: 12 },
  scroll: { flexShrink: 1 },
  scrollContent: { paddingHorizontal: 20 },
  input: {
    ...font(),
    fontSize: 14,
    lineHeight: LINE_HEIGHT,
    color: AppColors.osInk,
    borderWidth: 1,
    borderColor: AppColors.osControlBorder,
    borderRadius: 10,
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputFocused: {
    borderWidth: 2,
    borderColor: AppColors.osPrimary,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  multiline: {
    minHeight: LINE_HEIGHT * 3 + 22,
    maxHeight: LINE_HEIGHT * 5 + 22,
    textAlignVertical: 'top',
  },
  choiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: AppColors.osGrey600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: AppColors.osPrimary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: AppColors.osPrimary,
  },
  choiceLabel: AppTextStyles.bodyLarge,
});

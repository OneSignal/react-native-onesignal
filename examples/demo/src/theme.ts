import { Platform, StyleSheet, type TextInputProps, type TextStyle } from 'react-native';

export const AppColors = {
  osPrimary: '#E54B4D',
  osInk: '#1F2328',
  osGrey700: '#57606A',
  osGrey600: '#6E7781',
  osGrey500: '#9AA2AC',
  osLightBackground: '#F7F7F7',
  osCardBackground: '#FFFFFF',
  osCardBorder: '#E5E7EB',
  osControlBorder: '#D5DAE1',
  osDivider: '#ECEEF2',
  osSwitchTrack: '#D0D5DD',
  osNeutralBackground: '#EEF0F3',
  osPressedOverlay: 'rgba(0,0,0,0.12)',
  osWarningBackground: '#FFF9E6',
  osWarningBorder: '#F2D68A',
  osWarningIcon: '#B7791F',
  osWarningText: '#6B4A12',
  osBackdrop: 'rgba(0,0,0,0.54)',
  osLogBackground: '#16181D',
  osLogHeader: '#1E2128',
  osLogBorder: 'rgba(255,255,255,0.08)',
  osLogBadge: '#2B303B',
  osLogMuted: '#7E8594',
  osLogText: '#D8DEE9',
  white: '#FFFFFF',
} as const;

export const AppSpacing = {
  gap: 8,
  section: 20,
  screenHorizontal: 16,
  scrollTop: 16,
} as const;

type FontWeight = 'regular' | 'medium' | 'semibold' | 'bold';

// Android loads assets/fonts/{file}.ttf by file name; iOS looks fonts up by PostScript name.
// Each weight is its own static file, so the weight is picked here instead of via fontWeight.
const FONT_FILES: Record<FontWeight, { android: string; ios: string }> = {
  regular: { android: 'GoogleSansFlex-Regular', ios: 'GoogleSansFlex-14pt' },
  medium: { android: 'GoogleSansFlex-Medium', ios: 'GoogleSansFlex-14ptMedium' },
  semibold: { android: 'GoogleSansFlex-SemiBold', ios: 'GoogleSansFlex-14ptSemiBold' },
  bold: { android: 'GoogleSansFlex-Bold', ios: 'GoogleSansFlex-14ptBold' },
};

export function font(weight: FontWeight = 'regular'): TextStyle {
  const files = FONT_FILES[weight];
  return { fontFamily: Platform.OS === 'ios' ? files.ios : files.android };
}

export const AppTextStyles = StyleSheet.create({
  headline: { ...font('semibold'), fontSize: 20, color: AppColors.osInk },
  headerTitle: { ...font('semibold'), fontSize: 16, color: AppColors.white },
  bodyLarge: { ...font(), fontSize: 16, color: AppColors.osInk },
  bodyMedium: { ...font(), fontSize: 14, color: AppColors.osInk },
  rowLabel: { ...font('medium'), fontSize: 13, color: AppColors.osInk },
  button: { ...font('medium'), fontSize: 13 },
  bodySmall: { ...font(), fontSize: 12, color: AppColors.osGrey600 },
  rowValue: { ...font(), fontSize: 12, color: AppColors.osGrey700 },
  sectionHeader: { ...font('semibold'), fontSize: 15, color: AppColors.osInk },
});

export const AppTheme = StyleSheet.create({
  card: {
    borderRadius: 12,
    backgroundColor: AppColors.osCardBackground,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: AppColors.osCardBorder,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.osDivider,
    marginVertical: 8,
  },
});

export const AppInputProps: TextInputProps = {
  autoCorrect: false,
  autoCapitalize: 'none',
  autoComplete: 'off',
  // Prevents Android Autofill / Credential Manager from walking the input on focus.
  // Without this, Android 14+ rebuilds the AssistStructure when a new input
  // appears (e.g. revealing the "Value" field in OutcomeModal) and force-stops
  // the UiAutomator2 instrumentation, making Appium tests fail mid-suite.
  importantForAutofill: 'no',
};

export const AppDialogStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: AppColors.osBackdrop,
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
  },
  container: {
    flexShrink: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: AppColors.osCardBackground,
    borderRadius: 24,
    overflow: 'hidden',
  },
  content: {
    flexShrink: 1,
    paddingTop: 20,
    paddingHorizontal: 20,
    gap: 12,
  },
  title: AppTextStyles.headline,
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  actionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  actionText: {
    ...font('semibold'),
    fontSize: 14,
    color: AppColors.osPrimary,
  },
  actionTextCancel: {
    color: AppColors.osGrey700,
  },
  actionTextDisabled: {
    color: AppColors.osGrey500,
  },
});

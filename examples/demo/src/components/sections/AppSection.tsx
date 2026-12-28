import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Icon from '@react-native-vector-icons/material-icons/static';

import { DEFAULT_APP_ID } from '../../config';
import { AppColors, AppTextStyles, AppTheme, font } from '../../theme';
import CardKvRow from '../CardKvRow';
import SectionCard from '../SectionCard';
import ToggleRow from '../ToggleRow';

interface Props {
  appId: string;
  consentRequired: boolean;
  privacyConsentGiven: boolean;
  onSetConsentRequired: (value: boolean) => void;
  onSetConsentGiven: (value: boolean) => void;
}

export default function AppSection({
  appId,
  consentRequired,
  privacyConsentGiven,
  onSetConsentRequired,
  onSetConsentGiven,
}: Props) {
  return (
    <SectionCard title="App" sectionKey="app">
      {appId === DEFAULT_APP_ID && <GuidanceBanner />}
      <View style={AppTheme.card}>
        <CardKvRow label="App ID" value={appId} valueTestID="app_id_value" copyable />
        <View style={AppTheme.divider} />
        <ToggleRow
          label="Consent Required"
          description="Require consent before SDK processes data"
          value={consentRequired}
          onValueChange={onSetConsentRequired}
          testID="consent_required_toggle"
        />
        {consentRequired && (
          <>
            <View style={AppTheme.divider} />
            <ToggleRow
              label="Privacy Consent"
              description="Consent given for data collection"
              value={privacyConsentGiven}
              onValueChange={onSetConsentGiven}
              testID="privacy_consent_toggle"
            />
          </>
        )}
      </View>
    </SectionCard>
  );
}

function GuidanceBanner() {
  return (
    <View style={styles.banner}>
      <Icon name="info-outline" size={16} color={AppColors.osWarningIcon} />
      <View style={styles.bannerText}>
        <Text style={styles.text}>Set your App ID and rebuild to test all features</Text>
        <Text
          style={styles.link}
          onPress={() => Linking.openURL('https://onesignal.com')}
          accessibilityRole="link"
        >
          Create an app at onesignal.com
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: AppColors.osWarningBackground,
    borderWidth: 1,
    borderColor: AppColors.osWarningBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerText: {
    flex: 1,
    gap: 4,
  },
  text: {
    ...AppTextStyles.bodySmall,
    color: AppColors.osWarningText,
  },
  link: {
    ...font('semibold'),
    fontSize: 12,
    color: AppColors.osPrimary,
  },
});

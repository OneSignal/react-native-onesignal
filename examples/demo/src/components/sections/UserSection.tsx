import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { AppColors, AppTextStyles, AppTheme } from '../../theme';
import ActionButton from '../ActionButton';
import ButtonGrid from '../ButtonGrid';
import CardKvRow from '../CardKvRow';
import DropdownMenu, { type DropdownAnchor, type DropdownOption } from '../DropdownMenu';
import UserJwtModal from '../modals/UserJwtModal';
import SectionCard from '../SectionCard';

const LANGUAGE_OPTIONS: DropdownOption[] = [
  { label: 'Device Default', value: '' },
  { label: 'English', value: 'en' },
  { label: 'Arabic', value: 'ar' },
  { label: 'Azerbaijani', value: 'az' },
  { label: 'Bosnian', value: 'bs' },
  { label: 'Catalan', value: 'ca' },
  { label: 'Chinese (Simplified)', value: 'zh-Hans' },
  { label: 'Chinese (Traditional)', value: 'zh-Hant' },
  { label: 'Croatian', value: 'hr' },
  { label: 'Czech', value: 'cs' },
  { label: 'Danish', value: 'da' },
  { label: 'Dutch', value: 'nl' },
  { label: 'Estonian', value: 'et' },
  { label: 'Finnish', value: 'fi' },
  { label: 'French', value: 'fr' },
  { label: 'Georgian', value: 'ka' },
  { label: 'Bulgarian', value: 'bg' },
  { label: 'German', value: 'de' },
  { label: 'Greek', value: 'el' },
  { label: 'Hindi', value: 'hi' },
  { label: 'Hebrew', value: 'he' },
  { label: 'Hungarian', value: 'hu' },
  { label: 'Indonesian', value: 'id' },
  { label: 'Italian', value: 'it' },
  { label: 'Japanese', value: 'ja' },
  { label: 'Korean', value: 'ko' },
  { label: 'Latvian', value: 'lv' },
  { label: 'Lithuanian', value: 'lt' },
  { label: 'Malay', value: 'ms' },
  { label: 'Norwegian', value: 'nb' },
  { label: 'Persian', value: 'fa' },
  { label: 'Polish', value: 'pl' },
  { label: 'Portuguese', value: 'pt' },
  { label: 'Punjabi', value: 'pa' },
  { label: 'Romanian', value: 'ro' },
  { label: 'Russian', value: 'ru' },
  { label: 'Serbian', value: 'sr' },
  { label: 'Slovak', value: 'sk' },
  { label: 'Spanish', value: 'es' },
  { label: 'Swedish', value: 'sv' },
  { label: 'Thai', value: 'th' },
  { label: 'Turkish', value: 'tr' },
  { label: 'Ukrainian', value: 'uk' },
  { label: 'Vietnamese', value: 'vi' },
];

interface Props {
  externalUserId: string | undefined;
  language: string;
  onLogin: (externalUserId: string, jwt?: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onUpdateUserJwt: (externalUserId: string, token: string) => Promise<void>;
  onSetLanguage: (language: string) => Promise<void>;
}

export default function UserSection({
  externalUserId,
  language,
  onLogin,
  onLogout,
  onUpdateUserJwt,
  onSetLanguage,
}: Props) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [updateJwtOpen, setUpdateJwtOpen] = useState(false);
  const [languageAnchor, setLanguageAnchor] = useState<DropdownAnchor | null>(null);
  const languageRowRef = useRef<React.ComponentRef<typeof TouchableOpacity>>(null);
  const isLoggedIn = !!externalUserId;
  const languageLabel =
    LANGUAGE_OPTIONS.find((option) => option.value === language)?.label ?? language;

  const openLanguageMenu = () => {
    languageRowRef.current?.measureInWindow((x, y, width, height) => {
      setLanguageAnchor({ x, y, width, height });
    });
  };

  return (
    <SectionCard title="User" sectionKey="user">
      <View style={AppTheme.card}>
        <CardKvRow
          label="External ID"
          value={externalUserId}
          valueTestID="user_external_id_value"
          copyable
        />
        <View style={AppTheme.divider} />
        <TouchableOpacity
          ref={languageRowRef}
          style={styles.row}
          onPress={openLanguageMenu}
          testID="user_language_dropdown"
        >
          <Text style={AppTextStyles.rowLabel}>Language</Text>
          <View style={styles.dropdownValue}>
            <Text style={AppTextStyles.rowValue} testID="user_language_value">
              {languageLabel}
            </Text>
            <Icon name="arrow-drop-down" size={22} color={AppColors.osGrey600} />
          </View>
        </TouchableOpacity>
      </View>
      <ButtonGrid>
        <ActionButton
          label={isLoggedIn ? 'Switch User' : 'Login User'}
          onPress={() => setLoginOpen(true)}
          testID="login_user_button"
        />
        {isLoggedIn && (
          <ActionButton
            label="Logout User"
            onPress={onLogout}
            variant="secondary"
            testID="logout_user_button"
          />
        )}
        {isLoggedIn && (
          <ActionButton
            label="Update User JWT"
            onPress={() => setUpdateJwtOpen(true)}
            variant="secondary"
            testID="update_user_jwt_button"
          />
        )}
      </ButtonGrid>
      <UserJwtModal
        visible={loginOpen}
        title="Login User"
        confirmLabel="Login"
        tokenPlaceholder="JWT Token (optional)"
        tokenRequired={false}
        onConfirm={(externalId, jwt) => void onLogin(externalId, jwt)}
        onClose={() => setLoginOpen(false)}
        externalIdTestID="login_user_id_input"
        tokenTestID="login_user_jwt_input"
        confirmTestID="singleinput_confirm_button"
      />
      <UserJwtModal
        visible={updateJwtOpen}
        title="Update User JWT"
        confirmLabel="Update"
        tokenPlaceholder="JWT Token"
        tokenRequired
        initialExternalId={externalUserId}
        onConfirm={(externalId, token) => {
          if (token) void onUpdateUserJwt(externalId, token);
        }}
        onClose={() => setUpdateJwtOpen(false)}
        externalIdTestID="update_jwt_external_id_input"
        tokenTestID="update_jwt_token_input"
        confirmTestID="update_jwt_confirm_button"
      />
      <DropdownMenu
        anchor={languageAnchor}
        options={LANGUAGE_OPTIONS}
        selectedValue={language}
        onSelect={onSetLanguage}
        onClose={() => setLanguageAnchor(null)}
        testIDPrefix="language_option"
      />
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownValue: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: -6,
  },
});

import React from 'react';
import { View } from 'react-native';

import { AppTheme } from '../../theme';
import ActionButton from '../ActionButton';
import ButtonGrid from '../ButtonGrid';
import SectionCard from '../SectionCard';
import { useSnackbar } from '../ToastProvider';
import ToggleRow from '../ToggleRow';

interface Props {
  locationShared: boolean;
  onSetLocationShared: (value: boolean) => void;
  onCheckLocationShared: () => Promise<boolean>;
  onRequestLocationPermission: () => void;
  onInfoTap?: () => void;
}

export default function LocationSection({
  locationShared,
  onSetLocationShared,
  onCheckLocationShared,
  onRequestLocationPermission,
  onInfoTap,
}: Props) {
  const showSnackbar = useSnackbar();

  const handleCheckLocation = async () => {
    const shared = await onCheckLocationShared();
    showSnackbar(`Location shared: ${shared}`);
  };

  return (
    <SectionCard title="Location" onInfoTap={onInfoTap} sectionKey="location">
      <View style={AppTheme.card}>
        <ToggleRow
          label="Location Shared"
          description="Share device location with OneSignal"
          value={locationShared}
          onValueChange={onSetLocationShared}
          testID="location_shared_toggle"
        />
      </View>
      <ButtonGrid>
        <ActionButton
          label="Prompt Location"
          onPress={onRequestLocationPermission}
          testID="prompt_location_button"
        />
        <ActionButton
          label="Check Location"
          variant="secondary"
          onPress={handleCheckLocation}
          testID="check_location_button"
        />
      </ButtonGrid>
    </SectionCard>
  );
}

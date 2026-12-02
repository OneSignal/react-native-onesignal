import React from 'react';

import { InAppMessageType, iamTypeLabel } from '../../models/InAppMessageType';
import ActionButton from '../ActionButton';
import ButtonGrid from '../ButtonGrid';
import SectionCard from '../SectionCard';

interface Props {
  onSendIam: (type: InAppMessageType) => void;
  onInfoTap?: () => void;
}

const PRIMARY_TYPES = new Set([
  InAppMessageType.TopBanner,
  InAppMessageType.CenterModal,
  InAppMessageType.BottomBanner,
  InAppMessageType.FullScreen,
]);

const IAM_TYPES: InAppMessageType[] = [
  InAppMessageType.TopBanner,
  InAppMessageType.CenterModal,
  InAppMessageType.BottomBanner,
  InAppMessageType.FullScreen,
  InAppMessageType.Carousel,
  InAppMessageType.Html,
  InAppMessageType.FullBleed,
  InAppMessageType.CarouselBleed,
];

export default function SendIamSection({ onSendIam, onInfoTap }: Props) {
  return (
    <SectionCard title="Send In-App Message" onInfoTap={onInfoTap} sectionKey="send_iam">
      <ButtonGrid>
        {IAM_TYPES.map((type) => (
          <ActionButton
            key={type}
            label={iamTypeLabel[type]}
            variant={PRIMARY_TYPES.has(type) ? 'primary' : 'secondary'}
            onPress={() => onSendIam(type)}
            testID={`send_iam_${type}_button`}
          />
        ))}
      </ButtonGrid>
    </SectionCard>
  );
}

export enum InAppMessageType {
  TopBanner = 'top_banner',
  BottomBanner = 'bottom_banner',
  CenterModal = 'center_modal',
  Html = 'html',
  FullScreen = 'full_screen',
  FullBleed = 'full_bleed',
  Carousel = 'carousel',
  CarouselBleed = 'carousel_bleed',
}

export const iamTypeLabel: Record<InAppMessageType, string> = {
  [InAppMessageType.TopBanner]: 'Top',
  [InAppMessageType.BottomBanner]: 'Bottom',
  [InAppMessageType.CenterModal]: 'Center',
  [InAppMessageType.Html]: 'HTML',
  [InAppMessageType.FullScreen]: 'Full',
  [InAppMessageType.FullBleed]: 'Full Bleed',
  [InAppMessageType.Carousel]: 'Carousel',
  [InAppMessageType.CarouselBleed]: 'Carousel Bleed',
};

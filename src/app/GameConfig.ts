
/**
 * The Winter Atelier
 * Central Game Configuration
 */

export const GAME_CONFIG = {
  /**
   * Oyunun referans çözünürlüğü.
   * Responsive ekran sistemi bu ölçüleri temel alacak.
   */
  viewport: {
    width: 1280,
    height: 720,
  },

  /**
   * PixiJS grafik motoru ayarları.
   */
  renderer: {
    backgroundColor: 0x17232f,

    // Pixel art için kenar yumuşatmayı kapatıyoruz.
    antialias: false,

    // Yüksek çözünürlüklü ekran desteği.
    autoDensity: true,

    // Gereksiz GPU yükünü sınırlıyoruz.
    maxResolution: 2,
  },

} as const;

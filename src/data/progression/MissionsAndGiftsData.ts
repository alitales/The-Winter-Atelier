export interface MissionDefinition {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
  readonly targetCount: number;
  readonly rewardGiftId: string;
}

export interface GiftDefinition {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly unlockHint: string;
  readonly message: string;
}

export const MISSIONS_DATA: readonly MissionDefinition[] = [
  {
    id: 'mission-pine-garden',
    title: 'Kış Bahçesini Işıklandır',
    description: 'Bahçeye 3 adet çam ağacı dikerek yılbaşı atmosferini başlat.',
    icon: '🌲',
    targetCount: 3,
    rewardGiftId: 'gift-hot-cocoa',
  },
  {
    id: 'mission-first-home',
    title: 'İlk Kış Evi',
    description: 'Evler sekmesinden haritaya 1 adet kış evi yerleştir.',
    icon: '🏡',
    targetCount: 1,
    rewardGiftId: 'gift-cabin-key',
  },
  {
    id: 'mission-enter-room',
    title: 'İçeri Adım At',
    description: 'Kurduğun evin üzerine çift tıkla ve bir odanın içine gir.',
    icon: '🚪',
    targetCount: 1,
    rewardGiftId: 'gift-winter-playlist',
  },
  {
    id: 'mission-cozy-hearth',
    title: 'Şömine Başı Sıcaklığı',
    description: 'Oda içine 1 şömine ve 1 desenli halı yerleştir.',
    icon: '🔥',
    targetCount: 2,
    rewardGiftId: 'gift-holiday-letter',
  },
  {
    id: 'mission-holiday-surprise',
    title: 'Yılbaşı Sürprizi',
    description: 'Bahçeye veya bir odanın içine 1 Yılbaşı Hediyesi bırak.',
    icon: '🎁',
    targetCount: 1,
    rewardGiftId: 'gift-snow-globe',
  },
];

export const GIFTS_DATA: readonly GiftDefinition[] = [
  {
    id: 'gift-hot-cocoa',
    title: 'Tarçınlı Sıcak Çikolata',
    subtitle: 'Kış Atölyesi İkramı',
    icon: '☕',
    unlockHint: '“Kış Bahçesini Işıklandır” görevini tamamla.',
    message:
      'Dışarıda kar yağarken ellerini ısıtacak en güzel şey: bol tarçınlı sıcak bir kupa ve sakin bir kış akşamı. Bahçedeki her ışık gibi bu yeni yıl da hep sıcak geçsin.',
  },
  {
    id: 'gift-cabin-key',
    title: 'Pirinç Kulübe Anahtarı',
    subtitle: 'Atölyenin İlk Hatırası',
    icon: '🗝️',
    unlockHint: '“İlk Kış Evi” görevini tamamla.',
    message:
      'Bu küçük dünyanın anahtarı artık tamamen sende. İstediğin kadar ev kurabilir, odaları dilediğin gibi değiştirebilir ve kendine ait sıcacık köşeler tasarlayabilirsin.',
  },
  {
    id: 'gift-winter-playlist',
    title: 'Şömine Başı Melodileri',
    subtitle: 'Özel Akşam Kartı',
    icon: '🎵',
    unlockHint: '“İçeri Adım At” görevini tamamla.',
    message:
      'Odun çıtırtısı, cama vuran kar taneleri ve hafif bir piyano sesi... İçeri adım attığın an dışarıdaki tüm gürültü durur, geriye sadece huzur kalır.',
  },
  {
    id: 'gift-holiday-letter',
    title: 'Mühürlü Yılbaşı Mektubu',
    subtitle: 'Ali’den Özel Not',
    icon: '✉️',
    unlockHint: '“Şömine Başı Sıcaklığı” görevini tamamla.',
    message:
      'Bu atölyeyi kurarken her kar tanesinde, her şömine ışığında senin gülümsemeni hayal ettim. Yeni yılda tüm hayallerin bu oda kadar sıcak ve aydınlık olsun.',
  },
  {
    id: 'gift-snow-globe',
    title: 'Kış Atölyesi Kar Küresi',
    subtitle: 'Koleksiyonun Final Parçası',
    icon: '🔮',
    unlockHint: '“Yılbaşı Sürprizi” görevini tamamla.',
    message:
      'Tüm görevleri tamamladın! Bu kar küresi, birlikte kurduğumuz Kış Atölyesi’nin sonsuz hatırası olarak koleksiyonunda hep parlayacak. Mutlu yıllar!',
  },
];
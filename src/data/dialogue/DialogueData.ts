export type PortraitMood = 'warm' | 'happy' | 'shy' | 'excited';

export type DialogueCategoryId = 'winter-talk' | 'atelier-home' | 'holiday-magic';

export interface DialogueChoice {
  readonly label: string;
  readonly nextLineIndex?: number;
  readonly replyText?: string;
  readonly replyMood?: PortraitMood;
}

export interface DialogueLine {
  readonly speaker: string;
  readonly mood: PortraitMood;
  readonly text: string;
  readonly choices?: readonly DialogueChoice[];
}

export interface DialogueSequence {
  readonly id: string;
  readonly title: string;
  readonly category: DialogueCategoryId;
  readonly categoryLabel: string;
  readonly icon: string;
  readonly side: 'left' | 'right';
  readonly lines: readonly DialogueLine[];
}

export const DIALOGUE_SEQUENCES: Record<string, DialogueSequence> = {
  welcome: {
    id: 'welcome',
    title: 'Atölyeye Hoş Geldin',
    category: 'holiday-magic',
    categoryLabel: 'Yılbaşı',
    icon: '❄️',
    side: 'left',
    lines: [
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'Hoş geldin... Burası senin için hazırladığım Kış Atölyesi.',
      },
      {
        speaker: 'Ali',
        mood: 'happy',
        text: 'Bahçeyi süsleyebilir, istediğin evi haritaya koyup çift tıklayarak içine girebilirsin.',
        choices: [
          {
            label: 'Hemen başlıyorum!',
            replyText: 'Harika! Ben buralardayım; ne zaman konuşmak istersen alttaki Diyalog tuşundan kataloğu açabilirsin.',
            replyMood: 'excited',
          },
          {
            label: 'Çok tatlı olmuş',
            replyText: 'Beğenmene çok sevindim. Hadi birlikte sıcacık bir yılbaşı köşesi kuralım.',
            replyMood: 'shy',
          },
        ],
      },
    ],
  },

  'first-house': {
    id: 'first-house',
    title: 'İlk Yuva',
    category: 'atelier-home',
    categoryLabel: 'Ev & Oda',
    icon: '🏡',
    side: 'right',
    lines: [
      {
        speaker: 'Ali',
        mood: 'excited',
        text: 'İlk evimizi kurdun! Bacasından duman bile tütmeye başladı.',
      },
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'Evin üzerine çift tıklarsan mimari bakış açılır; oradan istediğin odayı seçip içini dekore edebilirsin.',
      },
    ],
  },

  'first-room': {
    id: 'first-room',
    title: 'Odanın Sıcaklığı',
    category: 'atelier-home',
    categoryLabel: 'Ev & Oda',
    icon: '🕯️',
    side: 'left',
    lines: [
      {
        speaker: 'Ali',
        mood: 'happy',
        text: 'İçerisi dışarıdaki kardan sonra ne kadar sıcak, değil mi?',
      },
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'Mobilyaları duvarlara yaslamak için Q ve R tuşlarıyla 90 derece döndürebilirsin.',
      },
    ],
  },
};

export const DIALOGUE_CATALOG: readonly DialogueSequence[] = [
  {
    id: 'chat-fireplace',
    title: 'Şömine Başı Sohbeti',
    category: 'winter-talk',
    categoryLabel: 'Kış Sohbeti',
    icon: '🔥',
    side: 'left',
    lines: [
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'Dışarıda kar hiç durmadan yağıyor... Sence salonun ortasına bir şömine yakışmaz mı?',
        choices: [
          {
            label: 'Kesinlikle, hemen koyacağım',
            replyText: 'Şöminenin önüne de desenli bir halı ve koltuk koyarsak tam kış masalı olur.',
            replyMood: 'excited',
          },
          {
            label: 'Önce bahçeyi bitireyim',
            replyText: 'Haklısın, karlı çam ağaçları ve sokak lambalarıyla bahçe şimdiden harika görünüyor.',
            replyMood: 'happy',
          },
        ],
      },
    ],
  },
  {
    id: 'chat-gift-note',
    title: 'Yılbaşı Notu',
    category: 'holiday-magic',
    categoryLabel: 'Yılbaşı',
    icon: '🎁',
    side: 'right',
    lines: [
      {
        speaker: 'Ali',
        mood: 'shy',
        text: 'Bu küçük dünyayı yılbaşı için hazırlarken her detayında senin gülümsemeni hayal ettim.',
      },
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'İstediğin kadar ev kurabilir, odaları dilediğin gibi değiştirebilirsin. Burası tamamen senin.',
      },
    ],
  },
  {
    id: 'chat-architecture',
    title: 'Mimari & Odalar',
    category: 'atelier-home',
    categoryLabel: 'Ev & Oda',
    icon: '📐',
    side: 'left',
    lines: [
      {
        speaker: 'Ali',
        mood: 'happy',
        text: 'Dağ evi, orman evi, ağaç evi, göl kulübesi ve kış köşkü... Her birinin odaları farklı.',
      },
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'Evin içine girip odalara tıkladığında geniş koordinat ızgarasında dilediğin gibi yerleşim yapabilirsin.',
      },
    ],
  },
  {
    id: 'chat-snow-night',
    title: 'Karlı Gece',
    category: 'winter-talk',
    categoryLabel: 'Kış Sohbeti',
    icon: '🌙',
    side: 'right',
    lines: [
      {
        speaker: 'Ali',
        mood: 'warm',
        text: 'Pencerelerden vuran sarı ışıklar ve kar taneleri... En sevdiğim kış atmosferi tam olarak bu.',
        choices: [
          {
            label: 'Bence de çok huzurlu',
            replyText: 'Birazdan sıcak çikolata eşliğinde yeni bir köşe daha tasarlarız.',
            replyMood: 'happy',
          },
          {
            label: 'Biraz daha kar yağsın',
            replyText: 'Kar yağışı hiç bitmesin, bu atölye hep böyle sakin kalsın.',
            replyMood: 'shy',
          },
        ],
      },
    ],
  },
];
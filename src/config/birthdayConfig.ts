/**
 * Centralized personalization & "Enchanted Luxury Birthday Garden" palette configuration.
 */

export type SceneAct = 'intro' | 'unwrapping' | 'cake' | 'cutCake' | 'wishMade' | 'message' | 'finale';

export interface BirthdayConfig {
  recipientName: string;
  senderName: string;
  openingIntroText: string;
  openingTapPrompt: string;
  mainGreetingPrefix: string;
  mainGreetingLine: string;
  wishPrompt: string;
  cutCakePrompt: string;
  cutCakeSubtext: string;
  wishMadeMessage: string;
  messageKicker: string;
  supportingMessage: string;
  cardMessage: string;
  signature: string;
  finaleHeadline: string;
  finaleSubtext: string;
  finaleSignature: string;
  envelopeTitle: string;
  envelopeBody: string[];
  envelopeClosing: string;
  birthdaySurpriseKicker: string;
  birthdaySurpriseTitle: string;
  birthdaySurpriseBody: string[];
  birthdaySurpriseBlessings: string[];
  birthdaySurpriseClosing: string;
  starWishes: string[];
  candleCount: number;
  palette: {
    introBg: string;
    roomBg: string;
    gold: string;
    goldLight: string;
    goldDeep: string;
    dustyRose: string;
    blushPink: string;
    lavender: string;
    peach: string;
    sage: string;
    ivory: string;
    duskPlum: string;
    giftWrap: string;
    giftRibbon: string;
    cakeTiers: string[];
    balloons: string[];
    confetti: string[];
    fireworks: string[];
    banners: string[];
    fairyLight: string;
  };
}

export const BIRTHDAY_CONFIG: BirthdayConfig = {
  recipientName: 'Aarti',
  senderName: 'Your Brother',
  openingIntroText: 'A little garden surprise is waiting for you...',
  openingTapPrompt: 'Tap to unwrap your surprise',
  mainGreetingPrefix: 'Happy Birthday,',
  mainGreetingLine: 'Happy Birthday, Aarti!',
  wishPrompt: 'Make a wish, Aarti!',
  cutCakePrompt: 'Cut the Cake, Aarti!',
  cutCakeSubtext: 'Everyone is celebrating with you!',
  wishMadeMessage: 'Every beautiful wish is finding its way to you.',
  messageKicker: 'Cheers to another wonderful year',
  supportingMessage:
    'May your world always be filled with warm laughter, beautiful surprises, unforgettable adventures, and moments that make your heart smile.',
  cardMessage:
    'Wishing you endless laughter, sunlit garden mornings, unforgettable adventures, and all the warmth you bring to everyone around you.',
  signature: 'Warmest wishes, Your Brother',
  finaleHeadline: 'Happy Birthday, Aarti!',
  finaleSubtext: 'Keep shining. Keep smiling. Keep making every day brighter.',
  finaleSignature: 'Warmest wishes, Your Brother',
  envelopeTitle: 'A Special Birthday Toast',
  envelopeBody: [
    'Dear Bahina,',
    'We may tease each other, argue over the silliest things, and pretend not to notice how much we care — but honestly, having you as my bahina is one of the best gifts life has ever given me.',
    'Thank you for always having my back, sharing endless laughs, and making every family moment brighter. No matter how much we grow up, I will always be right here cheering for you, protecting you, and celebrating you.',
  ],
  envelopeClosing: 'Happy Birthday, Bahina — always your brother',
  birthdaySurpriseKicker: 'A Special Birthday Toast',
  birthdaySurpriseTitle: 'Here Is to Your Brightest Year Yet, Aarti',
  birthdaySurpriseBody: [
    'Today is all yours — the candles, the music, the laughter around the table, and every wish floating upward tonight. Another year older means another chapter filled with moments only you can make extraordinary.',
    'May this birthday mark the start of your happiest year yet: mornings full of calm joy, bold dreams turning into proud milestones, unexpected good news, and endless reasons to smile from the heart.',
  ],
  birthdaySurpriseBlessings: [
    'Every candle wish finding its way to you effortlessly',
    'New adventures, bright milestones, and laughter around every table',
    'Peace in your heart and sunshine in every single day ahead',
  ],
  birthdaySurpriseClosing: 'Happy Birthday, Aarti — shine brightest today and always!',
  starWishes: [
    'Warm sunlit mornings and unhurried coffee.',
    'Unforgettable trips to every place on your list.',
    'Loud laughter with the people who cherish you most.',
    'Good news arriving right when you need it.',
    'Sweet surprises waiting around every corner.',
    'Peaceful evenings that feel like home.',
    'Every small wish blooming into something bright.',
  ],
  candleCount: 5,
  palette: {
    introBg: '#231C24',
    roomBg: '#322931',
    gold: '#D8B268',
    goldLight: '#F3DFB1',
    goldDeep: '#9D7531',
    dustyRose: '#C7828C',
    blushPink: '#ECC6CB',
    lavender: '#C9B9DB',
    peach: '#F2CFB9',
    sage: '#8FA18C',
    ivory: '#FAF3E8',
    duskPlum: '#2A2128',
    giftWrap: '#F5E7DD',
    giftRibbon: '#D4AC60',
    cakeTiers: ['#FBF4EA', '#F0CFD3', '#F5DFC9'],
    balloons: ['#ECC6CB', '#D8B268', '#FAF3E8', '#C9B9DB', '#F2CFB9', '#A8B7A3'],
    confetti: ['#E5C178', '#DDA0A8', '#FAF3E8', '#C9B9DB', '#F2CFB9', '#9DB09A'],
    fireworks: ['#F8E5B8', '#EBB5BD', '#FFF9F0', '#D7C5EA', '#F4D1B8'],
    banners: ['#F7EFE2', '#ECC6CB', '#D8B268', '#C9B9DB', '#F2CFB9'],
    fairyLight: '#FFE2A8',
  },
};

// Speech boards before their first results: the columns they will carry.

export const SPEECH = {
  stt: {
    uz: {
      title: 'Nutqni taniş reytingi',
      cols: ['WER indeksi', 'FLEURS', 'Common Voice', 'USC', 'Spontan nutq', 'CER', 'RTFx', 'Kirill çiqişi', 'Qamrov'],
      empty: ['Natijalar hali yöq', 'Modellar baholangaç, şu yerda çiqadi.'],
    },
    en: {
      title: 'Speech recognition leaderboard',
      cols: ['WER index', 'FLEURS', 'Common Voice', 'USC', 'Spontaneous', 'CER', 'RTFx', 'Cyrillic output', 'Coverage'],
      empty: ['No results yet', 'Models will appear here once they are scored.'],
    },
  },
  tts: {
    uz: {
      title: 'Nutq sintezi reytingi',
      cols: ['Tuşunarlilik (CER)', 'Tabiiylik (MOS)', 'Birinçi audio', 'Ovozlar', 'Litsenziya'],
      empty: ['Natijalar hali yöq', 'Modellar baholangaç, şu yerda çiqadi.'],
    },
    en: {
      title: 'Speech synthesis leaderboard',
      cols: ['Intelligibility (CER)', 'Naturalness (MOS)', 'First audio', 'Voices', 'Licence'],
      empty: ['No results yet', 'Models will appear here once they are scored.'],
    },
  },
};

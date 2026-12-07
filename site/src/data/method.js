// Methodology, short. Section ids are shared by both languages so anchors
// survive a language switch. Inline `code` in strings is rendered as <code>.

export const FORMULA = 'normalised = max(0, (raw − chance) / (1 − chance)) × 100';
export const POLICY = 'https://github.com/idrock-ai/IdrockBench/blob/main/docs/leaderboard-policy.md';
export const RUNS = 'https://github.com/idrock-ai/IdrockBench/tree/main/runs';

export const METHOD = {
  uz: {
    toc: 'Mundarija',
    sections: [
      {
        id: 'indeks',
        h: 'Umumiy indeks',
        p: ['Har bir topşiriq natijasi qayta hisoblanadi: tasodifiy daraja 0, töliq töğri javob 100 böladi. Umumiy indeks oltita topşiriqning örtaçasi.'],
        formula: true,
        after: ['Modelda biror topşiriq natijasi bölmasa, indeks bor topşiriqlar böyiça hisoblanadi va yonida neçtasi hisobga olingani yoziladi, masalan 5/6.'],
        chanceTable: true,
      },
      {
        id: 'orinlar',
        h: 'Örinlar',
        p: [
          'Modellar umumiy indeks böyiça saralanadi. Bir xil örinni faqat indeksi teng modellar oladi.',
          'Har bir ustunda 95% oraliği eng yaxşi natija oraliğiga yetgan qiymatlar rang bilan ajratiladi.',
        ],
      },
      {
        id: 'baholash',
        h: 'Baholaş',
        p: [
          'Javobni ajratib bölmasa, u notöğri deb hisoblanmaydi: bu savol hisobdan çiqariladi.',
          'Savollarning yarmidan kami baholansa, natija çop etilmaydi va katakda «—» turadi. 80% dan kami baholansa, raqam sariq, tasodifiy darajadan oşmasa, kulrang böladi.',
        ],
      },
      {
        id: 'manba',
        h: 'Manba',
        p: ['Barça modellarni taşkilotçilar sinaydi. Har bir sinovning javoblari va ballari GitHubʼda oçiq.'],
        links: true,
      },
    ],
    links: {
      runs: 'Sinovlar, GitHub',
      policy: 'Reyting qoidalari, GitHub',
    },
  },

  en: {
    toc: 'Contents',
    sections: [
      {
        id: 'indeks',
        h: 'Overall index',
        p: ['Each task score is rescaled so that its chance level is 0 and a perfect score is 100. The overall index is the mean of the six tasks.'],
        formula: true,
        after: ['A model without a result on some task is averaged over the tasks it has, and the board shows how many were counted, such as 5/6.'],
        chanceTable: true,
      },
      {
        id: 'orinlar',
        h: 'Ranks',
        p: [
          'Models are ranked by the overall index. Only models with equal values share a rank.',
          'In each column, values whose 95% interval reaches the best result’s interval are shaded.',
        ],
      },
      {
        id: 'baholash',
        h: 'Scoring',
        p: [
          'An answer that cannot be parsed is not counted as wrong: the question is left out of the score.',
          'If fewer than half of the questions could be scored, the result is not published and the cell shows “—”. Below 80%, the number is ochre; at or below chance, grey.',
        ],
      },
      {
        id: 'manba',
        h: 'Source',
        p: ['All models are run by the organisers. The answers and scores of every run are public on GitHub.'],
        links: true,
      },
    ],
    links: {
      runs: 'Runs, GitHub',
      policy: 'Leaderboard policy, GitHub',
    },
  },
};

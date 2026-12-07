// Dated changes to the published benchmark, newest first. Facts only, taken
// from the repository history; each entry names what changed, not why it matters.
// `tags` are keys under news.tag.* in the dictionaries.

export const CHANGELOG = [
  {
    date: '2026-08-25',
    tags: ['models', 'method'],
    uz: {
      title: 'Alloma Instruct oilasi qöşildi',
      items: [
        'Uçta özbek tiliga moslaştirilgan model: 1B, 3B va 8B, mualliflar çiqargan F16 körinişida, kvantlaşsiz.',
        'Umumiy indeks endi modelda bor topşiriqlar böyiça hisoblanadi va qisman deb belgilanadi.',
      ],
    },
    en: {
      title: 'Alloma Instruct family added',
      items: [
        'Three Uzbek-tuned models at 1B, 3B and 8B, served at the F16 their authors released, without quantisation.',
        'The overall index is now computed over the tasks a model has, and marked as partial.',
      ],
    },
  },
  {
    date: '2026-08-23',
    tags: ['tasks', 'site'],
    uz: {
      title: 'Oltita yönaliş ham reytingda',
      items: [
        'Körsatmaga amal qiliş (IFEval) ön beşta modelning hammasida ölçandi.',
        'Reyting jadvali oltita yönalişni bitta jadvalda körsatadi.',
      ],
    },
    en: {
      title: 'All six tracks on the board',
      items: [
        'Instruction following (IFEval) measured on all fifteen models.',
        'The leaderboard shows the six tracks in one table.',
      ],
    },
  },
  {
    date: '2026-08-22',
    tags: ['tasks'],
    uz: {
      title: 'Mantiq yönalişi töldirildi',
      items: [
        'Mantiq va topişmoq kataklari har bir model uçun töldirildi.',
        'DiffusionGemma umumiy indeks oldi.',
      ],
    },
    en: {
      title: 'Reasoning track completed',
      items: [
        'Reasoning and riddle cells filled in for every model.',
        'DiffusionGemma received an overall index.',
      ],
    },
  },
  {
    date: '2026-08-21',
    tags: ['method', 'tasks', 'models'],
    uz: {
      title: 'Baholaş tizimi qayta qurildi',
      items: [
        'Har bir maʼlumotlar töplami öz topşiriği şartlariga muvofiqligi tekşirildi, har bir ball savol darajasidagi yozuvlardan hisoblanadi.',
        'DTM: 2019-yilgi milliy imtihondan 2\u00a0062 ta oçiq savol.',
        'Topişmoq yönalişi qöşildi: 101 ta naşr qilingan manbadan 331 ta xalq topişmoği, ikki şaklda — erkin javob va tört variantli tanlov.',
        'Ön beşta model, jumladan öşa kuni qöşilgan DiffusionGemma.',
      ],
    },
    en: {
      title: 'Benchmark rebuilt',
      items: [
        'Every dataset is checked against its task’s invariants, and every score is derived from per-item records.',
        'DTM: 2,062 public items from the 2019 national exam release.',
        'Riddle track added: 331 Uzbek folk riddles from 101 published sources, in two formats — free answer and four-option choice.',
        'Fifteen models, DiffusionGemma among them, added later the same day.',
      ],
    },
  },
];

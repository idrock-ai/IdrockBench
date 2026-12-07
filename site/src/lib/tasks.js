/**
 * The text tasks in board order. Names, descriptions and metric words live in
 * the dictionaries under task.<id>.*; chance level and whether a task counts in
 * the overall index come from results.json (see loadBoard).
 */
export const TASKS = [
  { id: 'dtm', slug: 'dtm', items: 2062 },
  { id: 'reasoning_uz', slug: 'mantiq', items: 100 },
  { id: 'translation_uz', slug: 'tarjima', items: 800 },
  { id: 'ifeval_uz', slug: 'korsatma', items: 535 },
  { id: 'zarbulmasal', slug: 'topishmoq', items: 331 },
  { id: 'zarbulmasal_mc', slug: 'topishmoq-tanlov', items: 331 },
];

export const taskBySlug = (slug) => TASKS.find((t) => t.slug === slug);
export const taskById = (id) => TASKS.find((t) => t.id === id);

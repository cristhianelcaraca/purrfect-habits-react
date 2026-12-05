export const CATS = [
  {
    id: "phys",
    pt: "Saúde física",
    en: "Physical Health",
    e: "💪",
    bg: "bg-mint-light",
    h: [
      "Exercise / Workout",
      "Walking 10,000 steps",
      "Stretching",
      "Yoga",
      "Sleep 8 hours",
    ],
    hp: [
      "Exercício / Treino",
      "Caminhar 10 000 passos",
      "Alongamentos",
      "Yoga",
      "Dormir 8 horas",
    ],
  },
  {
    id: "life",
    pt: "Estilo de vida saudável",
    en: "Healthy Lifestyle",
    e: "🥗",
    bg: "bg-sunny-light",
    h: [
      "Drink water",
      "Eat healthy",
      "Take vitamins",
      "Avoid sugar",
      "Sleep before 11 PM",
    ],
    hp: [
      "Beber água",
      "Comer saudável",
      "Tomar vitaminas",
      "Evitar açúcar",
      "Dormir antes das 23h",
    ],
  },
  {
    id: "learn",
    pt: "Aprendizagem e desenvolvimento",
    en: "Learning & Growth",
    e: "📚",
    bg: "bg-lavender-light",
    h: [
      "Study",
      "Read a book",
      "Learn a new language",
      "Practice coding",
      "Complete an online course",
    ],
    hp: [
      "Estudar",
      "Ler um livro",
      "Aprender uma nova língua",
      "Praticar programação",
      "Concluir um curso online",
    ],
  },
  {
    id: "mind",
    pt: "Bem-estar mental",
    en: "Mental Wellness",
    e: "🧘",
    bg: "bg-coral-light",
    h: [
      "Meditation",
      "Journaling",
      "Practice gratitude",
      "Breathing exercises",
      "Digital detox",
    ],
    hp: [
      "Meditação",
      "Escrever um diário",
      "Praticar gratidão",
      "Exercícios de respiração",
      "Desintoxicação digital",
    ],
  },
  {
    id: "prod",
    pt: "Produtividade e organização",
    en: "Productivity",
    e: "⏰",
    bg: "bg-mint-light",
    h: [
      "Plan the day",
      "Wake up early",
      "Organize workspace",
      "Complete daily tasks",
      "Avoid procrastination",
    ],
    hp: [
      "Planear o dia",
      "Acordar cedo",
      "Organizar o espaço de trabalho",
      "Concluir as tarefas do dia",
      "Evitar a procrastinação",
    ],
  },
  {
    id: "pers",
    pt: "Vida pessoal",
    en: "Personal Life",
    e: "🏡",
    bg: "bg-sunny-light",
    h: [
      "Spend time with family",
      "Take care of plants",
      "Practice a hobby",
      "Skincare routine",
      "Keep the house tidy",
    ],
    hp: [
      "Passar tempo com a família",
      "Cuidar das plantas",
      "Praticar um hobby",
      "Rotina de cuidados da pele",
      "Manter a casa arrumada",
    ],
  },
];

// Lista plana de hábitos; cada um tem um id único (ex: "phys0")
export const DEFAULTS = CATS.flatMap((c) =>
  c.h.map((title, i) => ({
    id: c.id + i,
    title,
    pt: c.hp[i],
    cat: c.id,
    emoji: c.e,
  })),
);

export const PRIZES = [
  ["🐟", "Peixinho", "Fish treat"],
  ["🧶", "Novelo", "Yarn ball"],
  ["🥛", "Leitinho", "Milk"],
  ["⭐", "Estrela", "Star"],
  ["🎀", "Laço", "Bow"],
  ["🐭", "Ratinho", "Toy mouse"],
];

export const pad = (n) => String(n).padStart(2, "0");
export const key = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // Date -> "2026-12-01"

// Dias seguidos com pelo menos 1 hábito feito (logs = { "2026-12-01": ["phys0", ...] })
export function streakOf(logs) {
  const d = new Date();
  let n = 0;
  if (!(logs[key(d)] || []).length) d.setDate(d.getDate() - 1); // hoje ainda vazio: conta desde ontem
  while ((logs[key(d)] || []).length) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function bestStreakOf(logs) {
  let best = 0,
    cur = 0,
    prev = null;
  Object.keys(logs)
    .filter((k) => logs[k].length)
    .sort()
    .forEach((k) => {
      const d = new Date(k + "T00:00");
      cur = prev && Math.round((d - prev) / 864e5) === 1 ? cur + 1 : 1;
      best = Math.max(best, cur);
      prev = d;
    });
  return best;
}

// Nome do hábito no idioma atual (os hábitos criados pelo utilizador ficam como foram escritos)
export const hname = (h, L) => (h.custom ? h.title : L(h.pt, h.title));

// Quantos dias para trás o utilizador pode editar (hoje = 0)
export const MAX_BACK = 7;
// Soma (ou subtrai) dias a uma data em texto: shiftDay('2026-12-05', -1) -> '2026-12-04'
export const shiftDay = (k, n) => {
  const d = new Date(k + "T00:00");
  d.setDate(d.getDate() + n);
  return key(d);
};
// Diferença em dias entre duas datas em texto (a - b)
export const daysBetween = (a, b) =>
  Math.round((new Date(a + "T00:00") - new Date(b + "T00:00")) / 864e5);

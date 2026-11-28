export const factions = {
  warrior: 'Воин',
  ranger: 'Рейнджер',
  warlock: 'Колдун',
};

export const roles = {
  tank: { name: 'Танк', group: 'tank', survival: 1, damage: .25 },
  ranged: { name: 'Танк дальнего боя', group: 'tank', survival: .85, damage: .45 },
  hybrid: { name: 'Танк-гибрид', group: 'tank', survival: .8, damage: .45 },
  damage: { name: 'Урон', group: 'damage', survival: .3, damage: 1 },
  support: { name: 'Поддержка', group: 'support', survival: .5, damage: .7 },
  healer: { name: 'Лекарь', group: 'support', survival: .9, damage: .35 },
  economy: { name: 'Экономика', group: 'support', survival: .4, damage: .3 },
};

const roster = [
  ['arthur', 'Артур', 'warrior', 'UR', 'tank', 'S'],
  ['marlena', 'Марлена', 'warrior', 'UR', 'damage', 'S'],
  ['daskal', 'Даскал', 'warrior', 'UR', 'tank', 'S'],
  ['harper', 'Харпер', 'warrior', 'UR', 'support', 'A'],
  ['zoya', 'Зоя', 'warrior', 'UR', 'damage', 'A'],
  ['shadow', 'Шэдоу', 'ranger', 'UR', 'ranged', 'S'],
  ['louis', 'Луи', 'ranger', 'UR', 'tank', 'S'],
  ['cynthia', 'Синтия', 'ranger', 'UR', 'damage', 'A'],
  ['red-lady', 'Красная Леди', 'ranger', 'UR', 'damage', 'A'],
  ['bell', 'Белл', 'ranger', 'UR', 'support', 'A'],
  ['billy', 'Билли', 'warlock', 'UR', 'tank', 'A'],
  ['ulfrid', 'Ульфрид', 'warlock', 'UR', 'tank', 'S'],
  ['annie', 'Анни', 'warlock', 'UR', 'damage', 'A'],
  ['joker', 'Джокер', 'warlock', 'UR', 'damage', 'A'],
  ['nicole', 'Николь', 'warlock', 'UR', 'support', 'A'],
  ['bella', 'Белла', 'warrior', 'SSR', 'tank', 'A'],
  ['lucius', 'Люциус', 'warrior', 'SSR', 'tank', 'B'],
  ['sivir', 'Сивир', 'warrior', 'SSR', 'damage', 'C'],
  ['claire', 'Клэр', 'warrior', 'SSR', 'damage', 'B'],
  ['kesso', 'Кессо', 'warrior', 'SSR', 'damage', 'C'],
  ['celia', 'Селия', 'warrior', 'SSR', 'economy', 'C'],
  ['griffith', 'Гриффит', 'ranger', 'SSR', 'ranged', 'A'],
  ['bestar', 'Бестар', 'ranger', 'SSR', 'damage', 'B'],
  ['ash', 'Эш', 'ranger', 'SSR', 'damage', 'D'],
  ['grenwald', 'Гренвальд', 'warlock', 'SSR', 'damage', 'A'],
  ['stellar', 'Стеллар', 'warlock', 'SSR', 'healer', 'A'],
  ['hastar', 'Хастар', 'warlock', 'SSR', 'hybrid', 'B'],
  ['durant', 'Дюран', 'warrior', 'SR', 'tank'],
  ['william', 'Уильям', 'warrior', 'SR', 'damage'],
  ['robin', 'Робин', 'ranger', 'SR', 'damage'],
  ['kafa', 'Кафа', 'warlock', 'SR', 'damage'],
];

export const heroes = roster.map(([id, name, faction, rarity, role, tier]) => ({
  id, name, faction, rarity, role, tier,
}));
export const byId = new Map(heroes.map(hero => [hero.id, hero]));

export const presets = [
  { label: 'Воины · 2 UR', squad: ['arthur', 'lucius', 'sivir', 'bella', 'marlena'], bench: [] },
  { label: 'Крысиный рой', squad: ['arthur', 'bella', 'stellar', 'marlena', 'grenwald'], bench: [] },
  { label: 'Сильный состав KMA', squad: ['arthur', 'billy', 'ulfrid', 'annie', 'joker'], bench: ['marlena'] },
];

export const capacity = { squad: 5, bench: 3 };

export function restore(value) {
  const seen = new Set();
  const clean = group => {
    const saved = Array.isArray(value?.[group]) ? value[group] : [];
    return Array.from({ length: capacity[group] }, (_, index) => {
      const id = saved[index];
      if (!byId.has(id) || seen.has(id)) return null;
      seen.add(id);
      return id;
    });
  };
  return { squad: clean('squad'), bench: clean('bench') };
}

export function factionBonus(counts) {
  const [largest = 0, next = 0] = Object.values(counts).sort((a, b) => b - a);
  if (largest === 5) return 20;
  if (largest === 4) return 15;
  if (largest === 3) return next === 2 ? 10 : 5;
  return 0;
}

export function evaluate(state) {
  const squad = state.squad.filter(Boolean).map(id => byId.get(id));
  const counts = { warrior: 0, ranger: 0, warlock: 0 };
  const balance = { tank: 0, damage: 0, support: 0 };
  let survival = 0;
  let damage = 0;

  for (const hero of squad) {
    const role = roles[hero.role];
    counts[hero.faction]++;
    balance[role.group]++;
    survival += role.survival;
    damage += role.damage;
  }

  const bonus = squad.length === capacity.squad ? factionBonus(counts) : 0;
  const reserve = state.bench.filter(Boolean).length;
  const buff = (1 + bonus / 100) * (reserve > 0 ? 1.2 : 1);
  survival *= buff;
  damage *= buff;
  const relativeSurvival = survival / (3.6 * 1.15);
  const relativeDamage = damage / (2.75 * 1.15);
  const score = Math.round(100 * relativeSurvival ** .6 * relativeDamage ** .4);
  return { bonus, score, survival, damage, counts, balance, reserve, size: squad.length };
}

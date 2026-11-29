// Reference anchors: KMA public Sanctuary and hero progression data.
const grain = {2:32,3:983,4:2598,5:19730,6:92710,7:235800,8:395600,9:605800,10:748700,15:6474000,20:60030000,25:277900000,30:1356000000};
const herbs = {9:208700,10:232900,15:2290000,20:18410000,25:97530000,30:441300000};
const stars = {3:17,4:19,5:28,6:47,7:61,8:80,9:96,10:112,15:201,20:247,25:292,30:326};
const seconds = {3:3,4:300,5:658,6:2063,7:5440,8:10895,9:15410,10:20123,15:80105,20:430820,25:1911955,30:8866423};
const antitoxin = {2:100,10:1500,11:2100,30:19900,44:47900,45:137900,60:1550000,90:20800000,91:21700000,148:168000000};
const prerequisites = {
  5: [['Стены', 3]], 6: [['Стены', 5]], 7: [['Полигон', 4], ['Зал альянса', 3]],
  8: [['Полигон', 6], ['Зал альянса', 5]], 9: [['Стены', 8], ['Зал альянса', 7]],
  10: [['Стены', 9], ['Лазарет', 7]], 11: [['Лаборатория', 7], ['Полигон', 10]],
  15: [['Лаборатория', 14], ['Полигон', 14], ['Сад трав', 7]],
  20: [['Лаборатория', 19], ['Зал альянса', 18], ['Ферма', 10]],
  25: [['Лаборатория', 24], ['Полигон', 24], ['Хранилище трав', 10]],
  30: [['Лаборатория', 29], ['Полигон', 29], ['Мастерская противоядия', 15]],
};
export const sanctuaryUnlocks = {
  3: 'Хранилища и хижина строителя', 4: 'Таверна, экипировка и первый отряд',
  5: 'Зал альянса и мастерские', 6: 'Карта мира, Полигон и Башня сокола',
  7: 'Лаборатория, Ворон, Арена и Лазарет', 8: 'Второй отряд и Сторожевая башня',
  9: 'Монумент и секретные операции', 10: 'Дуэль альянсов', 11: 'Конюшни и статуя колдунов',
  12: 'Статуя рейнджеров', 15: 'Мастерская Ворона', 16: 'Фракционная экспедиция',
  20: 'Третий отряд', 30: 'Предел героя 150, исследования для T10',
};
export const fragmentsPerStar = [10, 15, 20, 30, 40, 60, 125, 175, 200, 300];

function estimate(anchors, level, logarithmic = false) {
  if (Object.hasOwn(anchors, level)) return { value: anchors[level], estimated: false };
  const keys = Object.keys(anchors).map(Number);
  const upper = keys.findIndex(key => key > level);
  if (upper <= 0) return { value: null, estimated: false };
  const first = keys[upper - 1];
  const last = keys[upper];
  const fraction = (level - first) / (last - first);
  const a = anchors[first];
  const b = anchors[last];
  const value = logarithmic ? a * (b / a) ** fraction : a + (b - a) * fraction;
  return { value: Math.round(value), estimated: true };
}

export function sanctuaryStep(level) {
  return {
    level, grain: estimate(grain, level, true), herbs: level < 9 ? { value: 0 } : estimate(herbs, level, true),
    stars: estimate(stars, level), seconds: estimate(seconds, level, true),
    buildings: prerequisites[level], unlocks: sanctuaryUnlocks[level],
  };
}

export function heroCosts(fromStars, toStars, fromLevel, toLevel) {
  let fragments = 0;
  for (let step = Math.round(fromStars * 5); step < Math.round(toStars * 5); step++) {
    fragments += fragmentsPerStar[Math.floor(step / 5)] / 5;
  }
  let antidote = 0;
  let estimated = false;
  for (let level = fromLevel + 1; level <= Math.min(toLevel, 148); level++) {
    const step = estimate(antitoxin, level, true);
    antidote += step.value;
    estimated ||= step.estimated;
  }
  return { fragments, antidote, estimated, partial: toLevel > fromLevel && toLevel > 148 };
}

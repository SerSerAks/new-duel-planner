const tiers = [1, 3, 6, 10, 14, 17, 20, 24, 27, 30];
const road = [770000, 2800000, 6800000, 8600000, 11600000, 16400000, 21500000, 25500000, 30000000, 35000000, 40000000];
const expedition = [
  [1, 350938, 1151340, 355200],
  [5, 2006583, 2895720, 2055925],
  [10, 5137961, 5752395, 5329835],
  [20, 11119474, 11756375, 11582785],
  [30, 16005860, 16864655, 16672770],
  [40, 21349004, 22773645, 22238545],
  [50, 27971251, 29436840, 29136720],
  [60, 46478744, 48865309, 48738131],
];
const siege = [[13, 15], [14, 16], [15, 17], [17, 20], [19, 22], [21, 24], [23, 26], [25, 28], [26, 29], [27, 30]];
const groundsRequired = { 7: 4, 8: 6, 11: 10, 15: 14, 18: 17, 21: 20, 25: 24, 27: 26, 30: 29 };

export const factionNames = { warrior: 'Воин', ranger: 'Рейнджер', warlock: 'Колдун' };
const factionColumns = { warrior: 1, ranger: 2, warlock: 3 };
const format = new Intl.NumberFormat('ru-RU');

function numberField(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

export function troopEstimate(grounds, t10) {
  if (!grounds) return null;
  let tier = tiers.findLastIndex(level => level <= grounds) + 1;
  if (tier === 10 && !t10) tier = 9;
  return { tier, nextLevel: tiers[tier], needsT10Check: grounds >= 30 && !t10 };
}

export function sanctuaryRequirements(level) {
  if (!level || level >= 30) return null;
  const target = level + 1;
  return {
    target,
    lab: target === 11 ? 7 : target >= 12 ? level : null,
    grounds: groundsRequired[target] ?? null,
  };
}

export function buildSummary(profile) {
  const sanctuary = numberField(profile.sanctuary);
  const grounds = numberField(profile.grounds);
  const lab = numberField(profile.lab);
  const squad = numberField(profile.squad);
  const tier = troopEstimate(grounds, profile.t10 === 'on');
  const upgrade = sanctuaryRequirements(sanctuary);
  const counts = road.filter(power => squad !== null && power <= squad).length;
  const faction = Object.hasOwn(factionColumns, profile.faction) ? profile.faction : null;
  const column = factionColumns[faction];
  const expeditionSteps = column && squad !== null ? expedition.filter(step => step[column] <= squad) : [];
  const checkpoint = expeditionSteps.at(-1);
  const nextCheckpoint = expedition[expeditionSteps.length];
  const siegeSteps = siege.flatMap(([min, max], i) => sanctuary >= min && sanctuary <= max ? [i + 1] : []);
  const buildingNeeds = upgrade ? [
    ['Лаборатория', upgrade.lab, lab],
    ['Полигон', upgrade.grounds, grounds],
  ].filter(([, required]) => required !== null).map(([label, required, value]) =>
    label + ' ' + required + (value === null ? ' (уровень не указан)' : value >= required ? ' (есть)' : ' (сейчас ' + value + ')')
  ) : [];
  const heroCap = sanctuary >= 5 ? sanctuary * 5 : sanctuary === 4 ? 15 : sanctuary ? 5 : null;

  return {
    'hero-planner': heroCap
      ? 'По уровню Святилища предел героя — ' + heroCap + '. Проверьте индивидуальные условия героя в игре.'
      : 'Укажите уровень Святилища, чтобы увидеть предел уровня героя.',
    troops: tier
      ? 'Ориентир по Полигону — T' + tier.tier + '. ' +
        (tier.needsT10Check ? 'Для T10 проверьте исследование в игре и отметьте открытие в профиле.' :
          tier.nextLevel ? 'Следующий ярус требует Полигон ' + tier.nextLevel + (tier.nextLevel === 30 ? ' и открытие T10 в исследованиях.' : '.') : 'T10 отмечен как открытый.')
      : 'Укажите уровень самого высокого Полигона.',
    'sanctuary-planner': upgrade
      ? 'Цель — Святилище ' + upgrade.target + '. ' +
        (buildingNeeds.length ? buildingNeeds.join(' · ') + '. ' : '') +
        'Остальные здания, звёзды и ресурсы сверяйте в игре.'
      : sanctuary >= 30 ? 'В профиле указан максимальный уровень Святилища.' : 'Укажите уровень Святилища.',
    'hero-road': squad === null
      ? 'Укажите мощь первого отряда.'
      : (counts ? 'По мощности достигнут порог сложности ' + counts + '. ' : '') +
        (counts < road.length ? 'Следующий порог — ' + format.format(road[counts]) + ' мощи отряда.' : 'Достигнут последний порог из таблицы.'),
    expedition: !sanctuary || sanctuary < 16
      ? 'Открытие режима сверяйте в игре. В справочнике указан уровень Святилища 16.'
      : faction && squad !== null
        ? 'Арена «' + factionNames[faction] + '». ' +
          (checkpoint ? 'По мощности достигнут опорный порог ' + checkpoint[0] + '. ' : '') +
          (nextCheckpoint ? 'Следующая точка таблицы — ' + nextCheckpoint[0] + ' (' + format.format(nextCheckpoint[column]) + ' мощи). ' : '') +
          'Промежуточные уровни и открытие арены проверьте в игре.'
        : 'Укажите основную фракцию и мощь отряда этой фракции, чтобы сверить опорные пороги.',
    'undead-siege': siegeSteps.length
      ? 'Святилище попадает в диапазон этапов ' + siegeSteps.join(', ') + '. Сложность выбирают R4/R5. Условия участия проверьте в карточке Осады.'
      : 'Проверьте допуск в карточке Осады. В справочнике первый диапазон начинается со Святилища 13.',
  };
}

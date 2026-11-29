import { expandedContent } from './expanded-content.mjs';
import { expandedTables } from './expanded-tables.mjs';
import { create, catalogueTable } from './guide-layout.mjs';
import { fragmentsPerStar, sanctuaryStep, sanctuaryUnlocks } from './planner-costs.mjs';
import { quizBank } from './quiz-bank.mjs';
import { factions, heroes, roles } from '../squad-builder/model.mjs';

const format = new Intl.NumberFormat('ru-RU');
const sortOrder = ['UR', 'SSR', 'SR'];
const schematic = {
  'elixir-scramble': ['Очередность объектов, условная схема поля', [
    ['1-я минута', 'Мастерские', 'Очки удержания'], ['1-я минута', 'Обзорная площадка', 'Усиление очков зданий'],
    ['1-я минута', 'Палатки и портал', 'Лечение и смена позиции'], ['10-я минута', 'Замок эликсира', 'Главная цель в центре'],
    ['10-я минута', 'Реликвии и алтарь', 'Боевые усиления'], ['13-я минута', 'Лагеря', 'Сбор свободными отрядами'],
  ]],
  'kingdom-war': ['Главные цели поля KvK, условная схема', [
    ['Северо-запад', 'Башня', 'Занять и удерживать'], ['Центр', 'Трон или храм', 'Проверить условие захвата'],
    ['Северо-восток', 'Башня', 'Подкреплять союзников'], ['Юго-запад', 'Башня', 'Следить за сменой гарнизона'],
    ['Резерв', 'Сборы', 'Освобождать окно под контратаку'], ['Юго-восток', 'Башня', 'Закрыть подход'],
  ]],
  'crystal-valley': ['Маршрут по Долине от старта до конца', [
    ['Старт', 'Выбрать жилу', 'Оставить марш под навыки'], ['До быстрой жилы', 'Бить крыс рядом', 'Поднимать уровни навыков'],
    ['Появление быстрой жилы', 'Вернуть свободные отряды', 'Проверить таймер'], ['Финиш', 'Собрать остаток', 'Проверить личную награду'],
  ]],
  'canyon-conquest': ['План трёх линий', [
    ['Линия A', 'Первая основная', 'Заранее подтвердить ведущего'],
    ['Линия B', 'Вторая основная', 'Оставить резерв для смены'],
    ['Линия C', 'Поддержка', 'Учитывать заявки и результат основных линий'],
  ]],
  'rallies': ['От старта сбора до возвращения', [
    ['До запуска', 'Назначить ведущего', 'Сообщить время и цель'], ['Таймер сбора', 'Участники присоединяются', 'Проверить расстояние'],
    ['Марш', 'Общий отряд идёт к цели', 'Вести учёт очередей'], ['Возврат', 'Разобрать результат', 'Вернуть защитников'],
  ]],
  'defense': ['Как устроены уровни защиты', [
    ['Уровень 1', 'Щит и ярость', 'Проверить таймеры'], ['Уровень 2', 'Разведка', 'Проверить походы и предупреждения'],
    ['Уровень 3', 'Гарнизон и помощь', 'Оставить сильный отряд дома'], ['Уровень 4', 'Лазарет', 'Лимит раненых и помощь'],
  ]],
  'rat-swarm': ['Линия обороны на повороте', [
    ['Подход', 'Контроль', 'Замедлить волну'], ['Поворот', 'Основной огонь', 'Покрыть длинный участок'],
    ['Выход', 'Резерв', 'Добрать выжившие цели'],
  ]],
};

function diagram(title, entries) {
  const figure = create('figure', 'guide-diagram');
  const list = create('ol');
  for (const [step, label, action] of entries) {
    const item = create('li');
    item.append(create('span', '', step), create('strong', '', label), create('p', '', action));
    list.append(item);
  }
  figure.append(create('figcaption', '', title), list);
  return figure;
}

function elixirClock() {
  const card = create('section', 'home-card');
  const label = create('label', 'roadmap-controls', 'Минута боя');
  const input = create('input');
  Object.assign(input, { type: 'range', min: -5, max: 30, step: 1, value: 0 });
  const result = create('output');
  const stages = [
    [-5, 'Подготовка стартового состава, захват закрыт.'],
    [1, 'Доступны мастерские, площадка, палатки и портал.'],
    [10, 'Дополнительно доступны замок, реликвии и алтарь.'],
    [13, 'Открыты лагеря. Свободные отряды могут собирать ресурсы.'],
    [30, 'Проверьте итог и личную награду.'],
  ];
  function update() {
    const minute = input.valueAsNumber;
    const stage = stages.findLast(([start]) => minute >= start);
    result.textContent = minute + ' мин. ' + stage[1];
  }
  label.append(input);
  card.append(create('h3', '', 'Таймлайн Гонки за эликсиром'), label, result);
  input.addEventListener('input', update);
  update();
  return card;
}

function kingdomEstimate() {
  const card = create('section', 'home-card kvk-estimate');
  const label = create('label', 'roadmap-controls', 'Удерживаемые башни');
  const input = create('select');
  for (let count = 0; count <= 4; count++) input.add(new Option(count, count));
  const result = create('output');
  function update() {
    const minutes = Math.ceil(7200 / (1 + Number(input.value) / 4) / 60);
    result.textContent = minutes + ' мин. при непрерывном контроле центра';
  }
  label.append(input);
  card.append(create('h3', '', 'Удержание центра по модели KMA'), label, result,
    create('p', 'home-muted', 'Расчёт для сценария с порогом 7 200 очков. Вариант победы и бонусы башен на №431 сверяйте по правилам текущего матча.'));
  input.addEventListener('change', update);
  update();
  return card;
}

function wordKey(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function quizSearch() {
  const section = create('section', 'home-card');
  const input = create('input');
  input.type = 'search';
  input.placeholder = 'Например, Артур щит';
  const label = create('label', 'roadmap-controls', 'Поиск по вопросу или ответу');
  const status = create('p', 'home-muted');
  status.setAttribute('role', 'status');
  const matches = create('div');
  const index = quizBank.map(row => [row, wordKey(row.join(' '))]);
  function show() {
    const terms = wordKey(input.value).split(' ').filter(Boolean);
    const rows = index.filter(([, words]) => terms.every(term => words.includes(term))).map(([row]) => row);
    status.textContent = rows.length ? 'Найдено ' + rows.length + ' из ' + quizBank.length : 'Совпадений нет. Попробуйте ключевое слово из вопроса.';
    matches.replaceChildren(...(rows.length ? [catalogueTable('Подсказки и ответы', ['Вопрос, в сокращении', 'Ответ'], rows)] : []));
  }
  label.append(input);
  input.addEventListener('input', show);
  const link = create('a', '', 'Источник: база вопросов по данным клиента');
  link.href = 'https://wiki-last-asylum.com/en/wiki/quiz';
  section.append(create('h3', '', 'Найти ответ'), label, status, matches, link);
  show();
  return section;
}

function heroRoster() {
  const section = create('section', 'home-card');
  const filter = create('select');
  filter.add(new Option('Все редкости', ''));
  for (const rarity of sortOrder) filter.add(new Option(rarity, rarity));
  const faction = create('select');
  faction.add(new Option('Все фракции', ''));
  for (const [key, name] of Object.entries(factions)) faction.add(new Option(name, key));
  const controls = create('div', 'profile-fields');
  const results = create('div');
  for (const [name, input] of [['Редкость', filter], ['Фракция', faction]]) {
    const label = create('label', '', name);
    label.append(input);
    controls.append(label);
    input.addEventListener('change', update);
  }
  function update() {
    const rows = heroes.filter(hero => (!filter.value || hero.rarity === filter.value) && (!faction.value || hero.faction === faction.value))
      .sort((a, b) => sortOrder.indexOf(a.rarity) - sortOrder.indexOf(b.rarity))
      .map(hero => [hero.name, factions[hero.faction], hero.rarity, roles[hero.role].name, hero.tier]);
    results.replaceChildren(catalogueTable('Список героев и ориентир приоритета', ['Герой', 'Фракция', 'Редкость', 'Роль', 'Приоритет'], rows));
  }
  section.append(create('h3', '', 'Герои по редкости и роли'), controls, results, create('p', 'home-muted', 'S–D — ориентир из справочной оценки, применимость зависит от режима и прокачки.'));
  update();
  return section;
}

function derivedTables(id) {
  if (id === 'hero-building') {
    return [catalogueTable('Фрагменты на полную звезду по справочной шкале', ['Переход', 'Фрагменты', 'За один шаг в 0,2 звезды'],
      fragmentsPerStar.map((count, index) => [index + ' → ' + (index + 1), count, count / 5]))];
  }
  if (id === 'hero-tier-list') {
    return [heroRoster(), catalogueTable('Преимущество фракций', ['Фракция', 'Против кого сильнее'], [
      ['Воин', 'Колдун'], ['Колдун', 'Рейнджер'], ['Рейнджер', 'Воин'],
    ])];
  }
  if (id === 'sanctuary-priority' || id === 'resources') {
    const levels = id === 'resources' ? [3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30] : Object.keys(sanctuaryUnlocks).map(Number);
    return [catalogueTable('Святилище: открытия и опорные пороги', ['Уровень', 'Звёзды', 'Примеры открытий'], levels.map(level => {
      const { stars, unlocks } = sanctuaryStep(level);
      return [level, (stars.estimated ? '≈ ' : '') + format.format(stars.value), unlocks || '—'];
    }))];
  }
  if (id === 'quiz') return [quizSearch()];
  if (id === 'elixir-scramble') return [elixirClock()];
  if (id === 'kingdom-war') return [kingdomEstimate()];
  return [];
}

export function mountExpanded(page, article) {
  const { id } = article;
  const sections = expandedContent.get(id) ?? [];
  const tables = expandedTables.get(id) ?? [];
  const extras = derivedTables(id);
  if (!sections.length && !tables.length && !extras.length) return;
  const panel = create('div', 'expanded-guide');
  for (const [title, body] of sections) {
    const section = create('section', 'home-card');
    section.append(create('h3', '', title), create('p', 'article-copy', body));
    panel.append(section);
  }
  if (schematic[id]) panel.append(diagram(...schematic[id]));
  panel.append(...extras);
  if (tables.length) {
    const section = create('section', 'home-card');
    section.append(create('h3', '', 'Таблицы и ориентиры'));
    section.append(...tables.map(({ title, headers, rows }) => catalogueTable(title, headers, rows)));
    panel.append(section);
  }
  const note = create('p', 'home-muted', 'Справочные значения приведены для сравнения. Условия и награды вашей версии проверяйте в игре. ');
  const link = create('a', '', 'Исходный справочник KMA');
  link.href = 'https://kma-alliance.github.io/#/' + id;
  note.append(link);
  if (id === 'hero-building') {
    const skills = create('a', '', 'Шкала значков навыков');
    skills.href = 'https://wiki-last-asylum.com/en/wiki/hero-skills';
    note.append(document.createTextNode(' · '), skills);
  }
  panel.append(note);
  page.append(panel);
}

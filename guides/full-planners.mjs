import { heroes } from '../squad-builder/model.mjs';
import { heroCosts, sanctuaryStep } from './planner-costs.mjs';
import { readProfile, serverAge, serverClock, offsets } from './profile-store.mjs';
import { dateLabel, timelineFor } from './new-server.mjs?v=guides-expanded-1';
import { catalogueTable, create } from './guide-layout.mjs?v=hero-planner-summary';

const format = new Intl.NumberFormat('ru-RU');
const integer = (min, max, value, step = 1) => ({ type: 'number', min, max, step, value, required: true });
const date = value => ({ type: 'date', value, min: '2024-01-01', max: '2099-12-31', required: true });

function fieldError(input) {
  const { badInput, valueMissing, rangeUnderflow, rangeOverflow, stepMismatch } = input.validity;
  if (badInput) return 'введите корректное значение';
  if (valueMissing) return 'заполните поле';
  const limit = value => input.type === 'number' ? format.format(Number(value)) : value;
  if (rangeUnderflow || rangeOverflow) return 'допустимо от ' + limit(input.min) + ' до ' + limit(input.max);
  if (stepMismatch) return Number(input.step) === 1 ? 'введите целое число' : 'введите значение с шагом ' + limit(input.step);
  return 'проверьте значение';
}

function formSection(title, intro, controls, compute) {
  const form = create('form', 'inline-planner');
  const grid = create('div', 'profile-fields');
  const result = create('div', 'planner-result');
  result.setAttribute('aria-live', 'polite');
  const fields = Object.entries(controls).map(([key, [label, options]]) => {
    const wrapper = create('label', '', label);
    const input = options.choices ? document.createElement('select') : document.createElement('input');
    if (options.choices) {
      for (const [value, text] of options.choices) input.add(new Option(text, value));
      input.value = options.value;
    } else Object.assign(input, options);
    wrapper.append(input);
    grid.append(wrapper);
    return { key, label, input };
  });
  function update() {
    const errors = [];
    for (const { label, input } of fields) {
      if (input.validity.valid) {
        input.removeAttribute('aria-invalid');
      } else {
        input.setAttribute('aria-invalid', 'true');
        errors.push(create('p', '', label + ' — ' + fieldError(input) + '.'));
      }
    }
    if (errors.length) {
      result.replaceChildren(...errors);
      return;
    }
    const values = Object.fromEntries(fields.map(({ key, input }) => [key, input.type === 'number' ? input.valueAsNumber : input.value]));
    result.replaceChildren(...compute(values));
  }
  form.append(create('h3', '', title), create('p', '', intro), grid, result);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', update);
  update();
  return form;
}

function source(path, name = 'Справочные данные KMA') {
  const link = create('a', '', name);
  link.href = 'https://kma-alliance.github.io/#/' + path;
  return link;
}

function metric(label, value) {
  const node = create('p');
  node.append(create('strong', '', label + ' '), document.createTextNode(value));
  return node;
}

function cost(value) {
  return value.value === null ? 'Нет данных' : (value.estimated ? '≈ ' : '') + format.format(value.value);
}

function hours(seconds) {
  const minutes = Math.ceil(seconds / 60);
  return (minutes >= 1440 ? Math.floor(minutes / 1440) + ' д ' : '') +
    (minutes >= 60 ? Math.floor(minutes % 1440 / 60) + ' ч ' : '') + minutes % 60 + ' мин';
}

export function mountSanctuaryPlanner() {
  const { sanctuary, lab, grounds } = readProfile();
  const current = Number(sanctuary) || 10;
  const known = { 'Лаборатория': lab, 'Полигон': grounds };
  const form = formSection('Калькулятор строительства', 'Рассчитывает последовательные улучшения самого Святилища. Дополнительные очереди можно использовать для обязательных зданий.', {
    from: ['Текущий уровень', integer(1, 30, current)],
    to: ['Целевой уровень', integer(1, 30, Math.min(current + 5, 30))],
    speed: ['Бонус скорости, %', integer(0, 500, 0, 0.1)],
  }, ({ from, to, speed }) => {
    if (to < from) return [create('p', '', 'Целевой уровень ниже текущего.')];
    if (to === from) return [create('p', '', 'Текущий уровень уже соответствует цели.')];
    const steps = Array.from({ length: to - from }, (_, index) => sanctuaryStep(from + index + 1));
    const totals = key => {
      const values = steps.map(step => step[key]);
      return {
        value: values.reduce((sum, item) => sum + (item.value ?? 0), 0),
        estimated: values.some(item => item.estimated),
        partial: values.some(item => item.value === null),
      };
    };
    const raw = totals('seconds');
    const total = key => {
      const quantity = totals(key);
      return cost(quantity) + (quantity.partial ? ' + неизвестные затраты' : '');
    };
    const time = value => (raw.estimated ? '≈ ' : '') + hours(value) + (raw.partial ? ' + неизвестное время' : '');
    const rows = steps.map(step => [step.level, cost(step.grain), cost(step.herbs), cost(step.stars),
      step.seconds.value === null ? 'Нет данных' : (step.seconds.estimated ? '≈ ' : '') + hours(step.seconds.value),
      step.buildings?.map(([building, level]) => building + ' ' + level +
        (known[building] && Number(known[building]) < level ? ' (в профиле ' + known[building] + ')' : '')).join(', ') || 'Сверить в игре',
      step.unlocks || '—']);
    return [metric('Зерно и древесина, каждого ресурса', total('grain')), metric('Травы', total('herbs')),
      metric('Порог звёзд для цели', cost(steps.at(-1).stars)),
      metric('Время без бонуса', time(raw.value)), metric('С бонусом скорости', time(raw.value / (1 + speed / 100))),
      catalogueTable('Улучшения Святилища', ['Ур.', 'Зерно / дерево', 'Травы', 'Звёзды', 'Время', 'Здания', 'Открытия'], rows)];
  });
  form.append(create('p', '', 'Звёзды — накопительный порог. Знак ≈ отмечает оценку между известными значениями. Стройки-предпосылки требуют отдельного времени и ресурсов.'), source('sanctuary-planner'));
  return form;
}

export function mountHeroInvestment() {
  const choices = heroes.map(hero => [hero.id, hero.name]);
  const form = formSection('Прокачка по уровням и звёздам', 'Выберите героя и цель. Для героя без прокачки можно указать текущий уровень 0. Для звёзд используйте шаг 0,2. Чтобы оценить срок, укажите запасы и обычный доход.', {
    hero: ['Герой', { choices, value: 'arthur' }],
    fromStars: ['Текущие звёзды', integer(0, 10, 2, .2)], toStars: ['Целевые звёзды', integer(0, 10, 8, .2)],
    fromLevel: ['Текущий уровень', integer(0, 150, 30)], toLevel: ['Целевой уровень', integer(1, 150, 60)],
    fragments: ['Фрагменты в запасе', integer(0, 100000, 0)], perWeek: ['Фрагменты в неделю', integer(0, 100000, 0)],
    antidote: ['Противоядие в запасе', integer(0, 1000000000000, 0)], perDay: ['Противоядие в день', integer(0, 1000000000000, 0)],
  }, ({ hero, fromStars, toStars, fromLevel, toLevel, fragments, perWeek, antidote, perDay }) => {
    if (toStars < fromStars || toLevel < fromLevel) return [create('p', '', 'Цели должны быть не ниже текущих значений.')];
    const selected = heroes.find(entry => entry.id === hero);
    const result = heroCosts(fromStars, toStars, Math.max(1, fromLevel), toLevel);
    const stock = (required, existing, income, period, { estimated = false, partial = false } = {}) => {
      const missing = Math.max(0, required - existing);
      const estimate = estimated ? '≈ ' : '';
      let shortage = missing ? estimate + format.format(missing) : '0';
      let time = 'Хватает';
      if (partial) {
        shortage = 'Неизвестно';
        time = 'Нет полной оценки';
      } else if (missing > 0) {
        time = income ? estimate + format.format(Math.ceil(missing / income)) + ' ' + period : 'Укажите доход';
      }
      return {
        required: partial && required === 0 ? 'Неизвестно' : estimate + format.format(required) + (partial ? ' + неизвестно' : ''),
        existing: format.format(existing),
        shortage,
        time,
      };
    };
    const fragmentStock = stock(result.fragments, fragments, perWeek, 'нед.');
    const antidoteStock = stock(result.antidote, antidote, perDay, 'дн.', result);
    const summary = catalogueTable('Итог прокачки · ' + selected.name + ' (' + selected.rarity + ')',
      ['Показатель', 'Фрагменты', 'Противоядие'], [
        ['Нужно', fragmentStock.required, antidoteStock.required],
        ['В запасе', fragmentStock.existing, antidoteStock.existing],
        ['Не хватает', fragmentStock.shortage, antidoteStock.shortage],
        ['Срок накопления', fragmentStock.time, antidoteStock.time],
      ], { rowHeaders: true });
    summary.classList.add('hero-planner-summary');
    const blocks = [summary];
    if (result.partial) {
      const first = Math.max(149, fromLevel + 1);
      const missingLevels = first === toLevel ? 'уровня ' + first : 'уровней ' + first + '–' + toLevel;
      blocks.push(create('p', '', 'В справочнике нет затрат противоядия для ' + missingLevels + '.'));
    }
    if (selected.rarity === 'UR' && toStars >= 8 && toLevel >= 30) blocks.push(create('p', '', 'Проверьте, открылся ли навык резерва у выбранного героя.'));
    const city = Number(readProfile().sanctuary);
    const cap = city >= 5 ? city * 5 : city === 4 ? 15 : 5;
    if (city && toLevel > cap) blocks.push(create('p', '', 'Святилище из профиля ограничивает уровень героя до ' + cap + '.'));
    return blocks;
  });
  form.append(create('p', '', 'Шкала фрагментов общая для этой модели. Сверьте её с карточкой героя при отличиях редкости или типа фрагментов.'), source('hero-planner'));
  return form;
}

export function mountLiveClocks(panel) {
  const profile = readProfile();
  const formatter = (timeZone) => new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'medium', timeZone });
  const utc = formatter('UTC');
  const local = formatter();
  const list = create('dl', 'duel-metrics');
  const times = ['Сервер', 'UTC', 'Устройство'].map(label => {
    const card = create('div');
    const clock = create('dd');
    card.append(create('dt', '', label), clock);
    list.append(card);
    return clock;
  });
  function refresh() {
    const now = new Date();
    const offset = panel.querySelector('select').value || profile.offset;
    const values = [utc.format(serverClock(now, offset).local), utc.format(now), local.format(now)];
    times.forEach((clock, index) => { clock.textContent = values[index]; });
  }
  panel.insertBefore(list, panel.querySelector('.profile-fields'));
  panel.addEventListener('input', refresh);
  refresh();
  const timer = setInterval(refresh, 1000);
  return () => clearInterval(timer);
}

export function mountTimeConverter() {
  const profile = readProfile();
  const today = serverClock(new Date(), profile.offset).local.toISOString().slice(0, 10);
  return formSection('Из серверного времени в местное', 'Вставьте дату и время из объявления. Результат учитывает переход на другой календарный день.', {
    day: ['Дата по серверу', date(today)], time: ['Время по серверу', { type: 'time', value: '18:00', required: true }],
    offset: ['Часовой пояс сервера', { choices: Object.entries(offsets), value: profile.offset }],
  }, ({ day, time, offset }) => {
    const instant = new Date(Date.parse(day + 'T' + time + ':00Z') - Number(offset) * 3600000);
    const local = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' });
    const reset = serverClock(instant, offset).nextReset;
    return [metric('На вашем устройстве', local.format(instant)),
      metric('По Москве', new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Moscow' }).format(instant)),
      metric('Следующий сброс по местному времени', local.format(reset))];
  });
}

export function mountServerCalendar() {
  const profile = readProfile();
  const options = [['all', 'Все открытия'], ['soon', 'Ближайшие две недели'], ['later', 'Позже'], ['past', 'Уже прошли']];
  return formSection('Открытия по календарю королевства', 'Для №431 используется Рубеж NEW. В остальных королевствах показываются справочные ориентиры.', {
    realm: ['Королевство', integer(1, 99999, Number(profile.realm) || 431)],
    opened: ['Дата открытия', date(profile.opened)],
    filter: ['Период', { choices: options, value: 'all' }],
  }, ({ realm, opened, filter }) => {
    const age = serverAge(opened, serverClock(new Date(), profile.offset).midnight) ?? 0;
    const match = {
      all: () => true,
      soon: item => item.last >= age && item.first < age + 14,
      later: item => item.first >= age + 14,
      past: item => item.last < age,
    };
    const items = timelineFor(opened, String(realm)).filter(match[filter]);
    const rows = items.map(item => [item.first === item.last ? item.first : item.first + '–' + item.last,
      dateLabel(opened, item), { text: item.title, route: item.route }, [item.certainty, item.tip].filter(Boolean).join('. ')]);
    return [metric('День королевства', age ? String(age) : 'Королевство ещё не открыто'),
      rows.length ? catalogueTable('Открытия', ['День', 'Дата', 'Открытие', 'Источник и подсказка'], rows) : create('p', '', 'В выбранном периоде нет вех из справочника.')];
  });
}

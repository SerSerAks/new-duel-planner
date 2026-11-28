import { readProfile } from './profile-store.mjs';

function field(label, options) {
  const wrapper = document.createElement('label');
  wrapper.append(label);
  const input = document.createElement('input');
  Object.assign(input, options);
  wrapper.append(input);
  return { wrapper, input };
}

function heading(text) {
  const item = document.createElement('h3');
  item.textContent = text;
  return item;
}

export function remainingStock(required, stock, weekly) {
  const missing = Math.max(0, required - stock);
  return { missing, weeks: missing && !weekly ? null : Math.ceil(missing / (weekly || 1)) };
}

export function calendarDate(isoDate, day) {
  const base = new Date(isoDate + 'T00:00:00Z');
  if (!Number.isFinite(base.getTime())) return null;
  base.setUTCDate(base.getUTCDate() + day - 1);
  return base;
}

function heroPlanner() {
  const form = document.createElement('form');
  form.className = 'inline-planner';
  form.addEventListener('submit', event => event.preventDefault());
  const tip = document.createElement('p');
  tip.textContent = 'Возьмите стоимость улучшения из игры и посчитайте одну валюту за раз.';
  const number = { type: 'number', min: '0', max: '1000000000000', step: '1', inputMode: 'numeric' };
  const required = field('Нужно для цели', { ...number, placeholder: '120' });
  const stock = field('Уже есть', { ...number, placeholder: '75' });
  const weekly = field('Получаю в неделю', { ...number, placeholder: '15' });
  const result = document.createElement('output');
  result.setAttribute('aria-live', 'polite');
  const format = new Intl.NumberFormat('ru-RU');
  function update() {
    const inputs = [required.input, stock.input, weekly.input];
    if (!required.input.value || inputs.some(input => !input.validity.valid)) {
      result.textContent = 'Введите стоимость улучшения и свои запасы.';
      return;
    }
    const { missing, weeks } = remainingStock(...inputs.map(input => Number(input.value)));
    result.textContent = missing === 0 ? 'Текущего запаса хватает.' :
      'Не хватает ' + format.format(missing) + ' ед. ' +
      (weeks === null ? 'Для расчёта срока укажите доход в неделю.' : 'Расчётный срок в неделях — ' + format.format(weeks) + '.');
  }
  form.append(heading('Калькулятор запаса'), tip, required.wrapper, stock.wrapper, weekly.wrapper, result);
  form.addEventListener('input', update);
  update();
  return form;
}

export const milestones = [
  [20, 21, 'Поиск вора', 'Первая возможная встреча. Повторы сверяйте в игре.'],
  [27, 27, 'Королевский переполох', 'Ориентир первого открытия.'],
  [29, 29, 'Анонс KvK', 'Проверьте соперника, подготовку и правила в карточке войны.'],
  [35, 48, 'Первый бой KvK', 'Ориентир по возрасту сервера. Точную субботу показывает игра.'],
  [50, 50, 'Лига альянсов', 'Ориентир доступности для прошедших отбор.'],
];

function serverPlanner() {
  const panel = document.createElement('section');
  panel.className = 'inline-planner';
  const profile = readProfile();
  const date = field('Дата открытия королевства', { type: 'date', value: profile.opened, min: '2024-01-01', max: '2099-12-31' });
  const list = document.createElement('ul');
  list.className = 'steps';
  list.setAttribute('aria-live', 'polite');
  const format = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  function update() {
    if (!date.input.validity.valid || !calendarDate(date.input.value, 1)) {
      const hint = document.createElement('li');
      hint.textContent = 'Введите дату открытия.';
      list.replaceChildren(hint);
      return;
    }
    list.replaceChildren(...milestones.map(([start, finish, label, message]) => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const first = format.format(calendarDate(date.input.value, start));
      const last = format.format(calendarDate(date.input.value, finish));
      title.textContent = label + ' · ' + (first === last ? first : first + ' – ' + last);
      item.append(title, document.createTextNode(' ' + message));
      return item;
    }));
  }
  const origin = document.createElement('p');
  origin.textContent = 'Королевство из профиля — №' + (profile.realm || '—') + '. Дату можно изменить для разового расчёта.';
  panel.append(heading('Календарь по дате открытия'), origin, date.wrapper, list);
  date.input.addEventListener('input', update);
  update();
  return panel;
}

export function plannerFor(id) {
  if (id === 'hero-planner') return heroPlanner();
  if (id === 'server-timeline') return serverPlanner();
  return null;
}

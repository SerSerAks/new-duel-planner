import { mountHeroInvestment, mountSanctuaryPlanner, mountServerCalendar, mountTimeConverter } from './full-planners.mjs?v=hero-planner-validation';
export { calendarDate } from './profile-store.mjs?v=guides-expanded-1';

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

export function plannerFor(id) {
  return {
    'hero-planner': () => {
      const section = document.createElement('section');
      section.append(mountHeroInvestment(), heroPlanner());
      return section;
    },
    'sanctuary-planner': mountSanctuaryPlanner,
    'server-timeline': mountServerCalendar,
    'time-zones': mountTimeConverter,
  }[id]?.() ?? null;
}

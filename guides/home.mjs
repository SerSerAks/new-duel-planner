import { calendarDate, milestones } from './planners.mjs';

const key = 'new-home-profile-v1';
const clocks = { '-2': 'UTC−2', 0: 'UTC', 2: 'UTC+2', 3: 'UTC+3' };
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const localTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
const number = new Intl.NumberFormat('ru-RU');
const codes = [
  'LATHX26', '2026LAPGP', 'LAW2CAFE', 'LAKIND26', 'R8T5N3W6', 'B6Y9F2L7', 'V9D3J7A5',
  'ALEXXXELA', 'BLANKLA', 'KORPEZLA', 'CHUPPERLA', 'LA350K6CN', 'LAHAL26', 'LA30W7F2M', 'LA25W8CM',
];

export const week = [
  ['Понедельник', 'День 1 · Ворон', 'Заберите Сокола. Используйте энергию и материалы Ворона, верните отряды со сбора.'],
  ['Вторник', 'День 2 · Стройка', 'Заберите здания с молотком, проведите UR-операции и отправьте UR-караваны.'],
  ['Среда', 'День 3 · Исследования', 'Заберите Сокола. Откройте сундуки Ворона, завершите исследования и потратьте свитки.'],
  ['Четверг', 'День 4 · Герои', 'Используйте найм и фрагменты героев. Вечером подготовьте Сокола и тренировку.'],
  ['Пятница', 'День 5 · Войска', 'Заберите Сокола, завершите тренировку и проверьте, какие ускорения засчитываются.'],
  ['Суббота', 'День 6 · Финал', 'Сверьте «Тему дня». Это может быть «Полное развитие II» или боевой этап.'],
  ['Воскресенье', 'Подготовка', 'Сохраните готовые задания Сокола на понедельник, если их таймер позволяет.'],
];

const dayMs = 86400000;
const hourMs = 3600000;
export function serverClock(now, offset) {
  const local = new Date(now.getTime() + offset * hourMs);
  const nextReset = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1) - offset * hourMs;
  return { weekday: (local.getUTCDay() + 6) % 7, nextReset, local };
}

export function upcomingMilestone(opened, localDay) {
  const opening = calendarDate(opened, 1);
  if (!opening) return null;
  const today = Date.UTC(localDay.getUTCFullYear(), localDay.getUTCMonth(), localDay.getUTCDate());
  const age = Math.floor((today - opening.getTime()) / dayMs) + 1;
  const next = milestones.find(([, end]) => end >= age);
  return { age, next };
}

function countdown(ms) {
  const seconds = Math.floor(Math.max(ms, 0) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(unit => String(unit).padStart(2, '0')).join(':');
}

function readProfile() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

export function mountHome(root, articleCount, sectionCount) {
  const get = id => root.querySelector('#' + id);
  const form = get('home-profile-form');
  const profile = readProfile();
  for (const input of form.elements) {
    if (Object.hasOwn(profile, input.name)) input.value = profile[input.name];
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', () => {
    if (!form.checkValidity()) return;
    try {
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(new FormData(form))));
      get('home-profile-status').textContent = 'Профиль сохранён.';
    } catch {
      get('home-profile-status').textContent = 'Браузер не разрешил сохранить данные.';
    }
    update();
  });

  const rows = week.map(([name, phase, tip]) => {
    const line = document.createElement('li');
    const day = document.createElement('span');
    const body = document.createElement('div');
    const label = document.createElement('strong');
    const description = document.createElement('p');
    day.textContent = name;
    label.textContent = phase;
    description.textContent = tip;
    body.append(label, description);
    line.append(day, body);
    return line;
  });
  get('home-week').append(...rows);
  get('home-stats').textContent = articleCount + ' гайда · ' + sectionCount + ' разделов · Главная обновлена 28 ноября 2026 года';

  for (const value of codes) {
    const row = document.createElement('li');
    const code = document.createElement('code');
    const button = document.createElement('button');
    button.type = 'button';
    code.textContent = value;
    button.textContent = 'Копировать';
    button.setAttribute('aria-label', 'Копировать ' + value);
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value);
        get('home-copy-status').textContent = 'Скопировано: ' + value;
      } catch {
        get('home-copy-status').textContent = 'Выделите и скопируйте код: ' + value;
      }
    });
    row.append(code, button);
    get('home-codes').append(row);
  }

  function update() {
    const now = new Date();
    const offset = Number(form.elements.offset.value || '-2');
    const clock = serverClock(now, offset);
    const [weekday, phase, tip] = week[clock.weekday];
    get('home-phase').textContent = weekday + ' · ' + phase;
    get('home-phase-tip').textContent = tip;
    get('home-reset').textContent = 'До расчётного сброса ' + countdown(clock.nextReset - now) +
      ' · ' + localTime.format(clock.nextReset) + ' по местному времени (' + clocks[offset] + ' сервер).';
    rows.forEach((row, index) => {
      if (index === clock.weekday) row.setAttribute('aria-current', 'date');
      else row.removeAttribute('aria-current');
    });
    const opened = form.elements.opened.value;
    const forecast = upcomingMilestone(opened, clock.local);
    const realm = form.elements.realm.value || '431';
    let text = 'Королевство №' + realm + '. ';
    if (forecast?.age > 0) {
      text += 'День ' + number.format(forecast.age) + '. ';
      if (forecast.next) {
        const [start, end, label] = forecast.next;
        const first = dateFormat.format(calendarDate(opened, start));
        const last = dateFormat.format(calendarDate(opened, end));
        text += label + ' · ' + (first === last ? first : first + ' – ' + last) + '.';
      } else text += 'Проверьте дальнейшие открытия в Монументе.';
    } else text += 'Проверьте дату открытия в профиле.';
    get('home-next').textContent = text;
    const sanctuary = Number(form.elements.sanctuary.value);
    const power = form.elements.power.value;
    const progress = sanctuary ? 'Текущий уровень — ' + number.format(sanctuary) + '. ' : '';
    const strength = power ? 'Мощь — ' + number.format(Number(power)) + '. ' : '';
    get('home-sanctuary').textContent = progress + strength +
      'Требования следующего уровня смотрите в карточке Святилища в игре.';
  }
  update();
  const interval = setInterval(update, 1000);
  return () => clearInterval(interval);
}

import { calendarDate } from './planners.mjs';
import { openingFromAge, readProfile, saveProfile, serverAge, serverClock } from './profile-store.mjs';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const entries = [
  [1, 1, 'hero', 'Марлена', 'Стартовый UR-герой урона для воинов.', 'hero-tier-list'],
  [1, 1, 'hero', 'Артур', 'Стартовый UR-танк. Держит передний ряд и прикрывает союзников.', 'hero-tier-list'],
  [1, 1, 'event', 'Ранние особые события', 'Доступ зависит от Святилища: «Последний рассвет» с уровня 5, «Викторина мудрости» с 6 и «Бродячий фантом» с 8. Смотрите также расписание режима.', 'events-calendar'],
  [2, 2, 'event', 'Битва на выживание', 'Ориентир первого запуска. Требуется Святилище 7.', 'survival-battle', 'Ориентир'],
  [3, 3, 'war', 'Демон-король', 'Возможное первое открытие. Смотрите карточку босса.', 'demon-king', 'Ориентир'],
  [4, 4, 'event', 'Сырная ловушка, уровни 1–2', 'Первое открытие по дорожной карте.', 'cheese-trap'],
  [4, 4, 'event', 'Караваны', 'Проверьте маршруты и награды после открытия.', 'caravans'],
  [4, 4, 'event', 'Лучший целитель', 'Ориентир начала семидневного события. KMA наблюдала его на 5-й день.', 'top-healer', 'Ориентир'],
  [7, 7, 'event', 'Сырная ловушка, уровень 3', 'Проверьте доступную сложность и условия на экране события.', 'cheese-trap'],
  [8, 8, 'hero', 'Синтия', 'Колесо героев. Проверяйте бесплатные попытки по таймеру.', 'hero-tier-list'],
  [8, 8, 'hero', 'Шэдоу', 'Танк рейнджеров. Ранний источник — пропуск героя.', 'hero-tier-list'],
  [8, 8, 'war', 'Первая Дуэль альянсов (AvA)', 'По модели KMA — первый понедельник с 8-го дня. Ранний матч проходит внутри королевства, без межсерверного набега. В другом справочнике указан 18-й день.', 'ava', 'Расчёт', 1],
  [12, 18, 'event', 'Долина кристальных скоплений', 'Окно первого запуска по KMA. Святилище 15. Время своего сеанса смотрите в игре после регистрации.', 'crystal-valley', 'Ориентир'],
  [13, 13, 'event', 'Гонка за эликсиром', 'Предварительно первая пятница с 13-го дня. Регистрация обычно с понедельника по среду. Святилище 15, альянсу не менее 7 дней. Первая гонка может быть на неделю позже.', 'elixir-scramble', 'Расчёт', 5],
  [14, 14, 'event', 'Сырная ловушка, уровень 4', 'Подберите доступный уровень ловушки.', 'cheese-trap'],
  [15, 15, 'event', 'Осада нежити', 'Ориентир открытия — через две недели. Запуск зависит от сбора улик Сокола и действий альянса.', 'undead-siege', 'Ориентир'],
  [15, 15, 'hero', 'Джокер', 'Первый источник — колесо героев. В англоязычных гайдах встречается Jester.', 'hero-tier-list'],
  [15, 15, 'hero', 'Анни', 'Первый источник — пропуск героя.', 'hero-tier-list'],
  [15, 21, 'event', 'Завоевание каньона', 'Окно первой игры по KMA. Нужны 15 зарегистрированных участников, заявки подают с тремя отрядами. Уровень входа смотрите в карточке. Святилище 15 можно взять как цель подготовки.', 'canyon-conquest', 'Ориентир'],
  [20, 21, 'event', 'Поиск вора', 'Первые золотые воры по дорожной карте. Следующие открытия ориентировочно раз в две недели.', 'thief-hunt', 'Ориентир'],
  [21, 21, 'event', 'Сырная ловушка, уровень 5', 'Сверьте доступность нового уровня в игре.', 'cheese-trap'],
  [22, 22, 'hero', 'Харпер', 'Первое появление в пропуске. Усиливает отряд воинов.', 'hero-tier-list'],
  [27, 27, 'war', 'Первый Королевский переполох', 'Альянсы одного королевства сражаются за город. Лидер победителя становится королём и распределяет придворные должности.', 'royal-city'],
  [29, 29, 'war', 'Анонс Войны королевств', 'Запишите соперника и неделю подготовки. Около этого этапа Дуэль получает межсерверных соперников и субботний набег, открываются межсерверные караваны.', 'kingdom-war', 'Ориентир'],
  [29, 29, 'hero', 'Даскал', 'Пропуск героя. По наблюдениям KMA, примерно через две недели появляется в ежедневных предложениях. Танк воинов.', 'hero-tier-list'],
  [30, 30, 'event', 'Сырная ловушка, уровень 6', 'Следующее повышение сложности.', 'cheese-trap'],
  [31, 31, 'hero', 'Харпер в Таверне', 'Ориентир появления в обычном найме. Проверьте состав пула до траты билетов.', 'hero-tier-list', 'Ориентир'],
  [35, 48, 'war', 'Первый бой KvK', 'Указаны возможные субботы из окна KMA. Обычно очки подготовки копят с воскресенья по пятницу. Дату боя и соперника подтверждает карточка KvK.', 'kingdom-war', 'Расчёт', 6],
  [36, 36, 'hero', 'Красная Леди', 'Герой урона для рейнджеров.', 'hero-tier-list'],
  [43, 43, 'hero', 'Ульфрид', 'Танк колдунов. В старых гайдах встречается имя Брайан.', 'hero-tier-list'],
  [45, 45, 'event', 'Сырная ловушка, уровень 7', 'Следующее повышение сложности.', 'cheese-trap'],
  [50, 50, 'war', 'Допуск к Лиге альянсов', 'Ориентир KMA: королевству больше 7 недель, альянс входит в топ-16. Это условия допуска, дату регистрации смотрите в игре.', 'alliance-league', 'Ориентир'],
  [57, 57, 'hero', 'Зоя', 'Герой урона для воинов.', 'hero-tier-list'],
  [60, 60, 'event', 'Сырная ловушка, уровень 8', 'Последняя ступень ловушки в первые 60 дней.', 'cheese-trap'],
  [64, 64, 'hero', 'Луи', 'Танк рейнджеров.', 'hero-tier-list'],
  [66, 66, 'hero', 'Пополнение Таверны', 'Ориентир для пяти героев: Синтия, Шэдоу, Анни, Джокер и Марлена. Сверьте список найма.', 'hero-tier-list', 'Ориентир'],
  [71, 71, 'hero', 'Белл', 'Поддержка рейнджеров.', 'hero-tier-list'],
  [78, 79, 'event', 'Руны Ворона и постройка для них', 'Ориентиры KMA: руны с 78-го дня, связанная постройка с 79-го.', 'research', 'Ориентир'],
  [85, 85, 'hero', 'Билли', 'Танк колдунов.', 'hero-tier-list'],
  [90, 90, 'event', 'Сырная ловушка, уровень 9', 'Ориентир повышения сложности по возрасту королевства.', 'cheese-trap'],
  [99, 99, 'hero', 'Николь', 'Последний UR-герой в этой дорожной карте.', 'hero-tier-list'],
  [120, 120, 'event', 'Сырная ловушка, уровень 10', 'Ориентир последнего уровня в дорожной карте.', 'cheese-trap'],
  [136, 160, 'war', 'Эра Возрождения', 'Прогноз первого сезона по наблюдениям KMA. Королевства входят группами, в описании этого формата — по 32. Сезон может ограничивать создание новых персонажей. Смотрите анонс игры.', 'era', 'Ориентир'],
];

const periods = [[1, 7], [8, 14], [15, 28], [29, 60]];
const category = { war: 'Войны и альянсы', event: 'События', hero: 'Герои' };
const heroNames = new Set(['Марлена', 'Артур', 'Синтия', 'Шэдоу', 'Джокер', 'Анни', 'Харпер', 'Даскал', 'Красная Леди', 'Ульфрид', 'Зоя', 'Луи', 'Белл', 'Билли', 'Николь']);

export function firstWeekdayOnOrAfter(opened, day, weekday) {
  return day + (weekday - calendarDate(opened, day).getUTCDay() + 7) % 7;
}

export function timelineFor(opened) {
  if (!calendarDate(opened, 1)) return [];
  return entries.map(([from, to, kind, title, tip, route, certainty, weekday]) => {
    const first = weekday === undefined ? from : firstWeekdayOnOrAfter(opened, from, weekday);
    let last = to === from ? first : to;
    if (weekday !== undefined && to !== from) {
      last = first + Math.floor((to - first) / 7) * 7;
    }
    return { from, first, last, kind, title, tip, route, certainty, weeklyWindow: weekday !== undefined && to !== from };
  }).sort((a, b) => a.first - b.first);
}

function dateLabel(opened, item) {
  const date = day => dateFormat.format(calendarDate(opened, day));
  if (item.weeklyWindow) {
    const dates = [];
    for (let day = item.first; day <= item.last; day += 7) dates.push(date(day));
    return dates.join(', ');
  }
  return item.first === item.last ? date(item.first) : date(item.first) + ' – ' + date(item.last);
}

function itemLink(item) {
  const a = document.createElement('a');
  a.href = '#/' + item.route;
  a.textContent = item.title;
  return a;
}

function rows(items, opened) {
  return items.map(item => {
    const tr = document.createElement('tr');
    const day = item.first === item.last ? String(item.first) : item.first + '–' + item.last;
    for (const value of [day, dateLabel(opened, item), itemLink(item), item.tip]) {
      const td = document.createElement('td');
      td.append(value);
      tr.append(td);
    }
    if (item.certainty) {
      const tag = document.createElement('small');
      tag.className = 'roadmap-tag';
      tag.textContent = item.certainty;
      tr.cells[2].append(tag);
    }
    return tr;
  });
}

export function mountNewServer(page) {
  page.append(document.getElementById('new-server-template').content.cloneNode(true));
  const get = id => page.querySelector('#' + id);
  for (const table of page.querySelectorAll('[data-roadmap-table]')) {
    table.append(get('roadmap-table').parentElement.tHead.cloneNode(true));
    table.createTBody().id = table.dataset.roadmapTable;
  }
  for (const button of page.querySelectorAll('[data-roadmap-jump]')) {
    const heading = get(button.dataset.roadmapJump);
    heading.tabIndex = -1;
    button.addEventListener('click', () => {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
  }
  let profile = readProfile();
  const form = get('roadmap-form');
  const age = get('roadmap-age');
  const categoryFilter = get('roadmap-category');
  const status = get('roadmap-status');
  const clock = serverClock(new Date(), profile.offset);
  const savedAge = serverAge(profile.opened, clock.midnight);
  age.max = serverAge('2024-01-01', clock.midnight) ?? 5000;
  age.value = savedAge ?? '';
  let opened = savedAge ? profile.opened : '';

  function draw() {
    const current = serverAge(opened, clock.midnight);
    const timeline = timelineFor(opened);
    const filtered = timeline.filter(item => !categoryFilter.value || item.kind === categoryFilter.value);
    const horizon = current + 14;
    const coming = timeline.filter(item => {
      if (item.last < current || item.first > horizon) return false;
      if (!item.weeklyWindow || item.first >= current) return true;
      return item.first + Math.ceil((current - item.first) / 7) * 7 <= horizon;
    });
    get('roadmap-label').textContent = current
      ? 'Королевство №' + profile.realm + ' · день ' + current + ' · открытие ' + dateFormat.format(calendarDate(opened, 1))
      : 'Укажите игровой день, чтобы рассчитать даты для королевства.';
    const upcoming = get('roadmap-upcoming');
    upcoming.replaceChildren(...coming.map(item => {
      const line = document.createElement('li');
      line.append(itemLink(item), ' · ' + dateLabel(opened, item));
      return line;
    }));
    get('roadmap-upcoming-empty').hidden = coming.length > 0;
    get('roadmap-upcoming-empty').textContent = current ? 'На ближайшие две недели в этой дорожной карте нет отметок.' : 'Даты появятся после ввода игрового дня.';
    get('roadmap-table').replaceChildren(...rows(filtered, opened));
    get('roadmap-table-count').textContent = filtered.length + ' позиций в календаре';
    for (const [i, [first, last]] of periods.entries()) {
      get('roadmap-week-' + i).replaceChildren(...rows(timeline.filter(item => item.first >= first && item.first <= last), opened));
    }
    get('roadmap-later').replaceChildren(...rows(timeline.filter(item => item.first > 60), opened));
    get('roadmap-heroes').replaceChildren(...timeline.filter(item => heroNames.has(item.title)).map(item => {
      const line = document.createElement('li');
      const bar = document.createElement('meter');
      bar.max = 100;
      bar.value = item.first;
      bar.setAttribute('aria-label', item.title + ', день ' + item.first);
      line.append(itemLink(item), bar, 'День ' + item.first);
      return line;
    }));
  }

  age.addEventListener('input', () => {
    status.textContent = '';
    opened = age.value && age.validity.valid ? openingFromAge(Number(age.value), clock.midnight) : '';
    draw();
  });
  categoryFilter.addEventListener('change', draw);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!opened) return;
    try {
      profile = { ...readProfile(), opened };
      saveProfile(profile);
      status.textContent = 'День сохранён в «Моём профиле».';
    } catch {
      status.textContent = 'Браузер не сохранил день. Даты на этой странице уже пересчитаны.';
    }
  });
  for (const [value, label] of Object.entries(category)) categoryFilter.add(new Option(label, value));
  draw();
}

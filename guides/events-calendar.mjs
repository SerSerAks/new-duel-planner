import { kingdom431Opening, readProfile, serverClock } from './profile-store.mjs';
import { calendarDate } from './planners.mjs';
import { milestone431, timelineFor } from './new-server.mjs';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export function eventDates431() {
  const timeline = timelineFor(kingdom431Opening, '431');
  const dates = new Map();
  for (const item of timeline) {
    if (item.kind === 'hero' || item.certainty !== milestone431) continue;
    const date = calendarDate(kingdom431Opening, item.first);
    if (date.getUTCFullYear() !== 2026) continue;
    if (!dates.has(item.first)) dates.set(item.first, { date, items: [] });
    dates.get(item.first).items.push(item);
  }
  return dates;
}

const schedule = [
  ['Воскресенье', 'Подготовка', 'Пройдите Викторину мудрости и проверьте новое окно Экспедиции. Сокола выполните заранее, награды оставьте на понедельник. Отправьте отряды на сбор к сбросу.', ['quiz', 'expedition']],
  ['Понедельник', 'Ворон', 'Заберите Сокола, используйте энергию и материалы Ворона, верните отряды со сбора. Если идёт цикл Эликсира, проверьте регистрацию. Обновление магазина сверяйте по его таймеру.', ['alliance-duel', 'elixir-scramble']],
  ['Вторник', 'Строительство', 'Подтвердите готовые стройки и отправьте UR-караваны и операции. Проверьте новое окно Экспедиции. Подготовьте Сокола к среде.', ['caravans', 'expedition']],
  ['Среда', 'Исследования', 'Заберите Сокола, откройте сундуки Ворона и завершите исследования. Для Короля демонов подберите фракцию и проверьте лимит атак. Сверьте крайний срок записи на Эликсир.', ['demon-king', 'elixir-scramble']],
  ['Четверг', 'Герои', 'Тратьте фрагменты, билеты найма, противоядие и значки навыка. Проверьте Экспедицию и результаты подбора на Эликсир. Выполните Сокола к пятнице.', ['hero-tier-list', 'expedition']],
  ['Пятница', 'Войска', 'Тренируйте войска и заберите Сокола. На неделе Эликсира проверьте свой состав и выбранный слот. KMA приводит 09:00, 18:00 и 23:00 по серверу как ориентиры.', ['troops', 'elixir-scramble']],
  ['Суббота', 'Финал', 'Сверьте тему Дуэли: «Полное развитие II» или «Набег». Проверьте Короля демонов и босса выходного дня. Если идёт KvK, откройте карточку боя.', ['alliance-duel', 'abyss-boss', 'kingdom-war']],
];

const thresholds = [
  [5, 'Последний рассвет', 'На молодом сервере.'],
  [6, 'Лучший целитель, Викторина, Сырная ловушка', 'Для Экспедиции альянса KMA указывает 10 участников с этим уровнем.'],
  [7, 'Битва на выживание, Арена', 'Проверьте, какие режимы уже открыты.'],
  [8, 'Король демонов, Бродячий фантом', 'Расписание зависит от цикла.'],
  [10, 'Дуэль, Каньон, караваны', 'Для Каньона проверьте условия заявки. В старых описаниях встречается порог 15.'],
  [13, 'Осада нежити', 'Нижняя граница первой сложности по справочнику. У выбранной сложности свой допуск.'],
  [15, 'Эликсир, Долина, Королевский переполох', 'Дополнительно проверьте рейтинг альянса, состав или слот.'],
  [16, 'Личная Экспедиция', 'Выберите открытую арену и нужную фракцию.'],
];

export const eventGroups = [
  {
    id: 'alliance',
    title: 'События альянса',
    entries: [
      ['Дуэль альянсов', 'Автоматически', 'Святилище 10. Альянс в топ-32 по мощи и проходит условия подбора.', 'Понедельник–суббота. Темы меняются по игровому таймеру.', 'alliance-duel'],
      ['AvA', 'Автоматически', 'Ранний ориентир — первый понедельник с 8-го дня. День открытия зависит от сервера.', 'Это название Дуэли. На молодом сервере соперник может быть из своего королевства.', 'ava'],
      ['Лига альянсов', 'Автоматически', 'Ориентир — королевству больше 7 недель, альянс входит в топ-16.', 'Сезонный зачёт на базе Дуэли. Период выдачи свитков смотрите в панели Лиги.', 'alliance-league'],
      ['Охотничий бой', 'R4/R5', 'В описании указан альянс от 20 участников. Рубеж №431 показывает день 21.', 'Один запуск за окно, пять волн. Время объявляют офицеры.', 'hunt-battle'],
      ['Экспедиция альянса', 'R4/R5', 'Ориентир допуска — 10 участников со Святилищем 6 или выше.', 'Шесть лагерей. Проверьте три попытки и текущую цель альянса.', 'alliance-expedition'],
      ['Сырная ловушка', 'В NEW — R5', 'Ориентир первого открытия — день 4. Для активации нужны 20 участников альянса.', 'Две ловушки по 30 минут. NEW проводит их днём по МСК. Точный час смотрите в объявлении альянса.', 'cheese-trap'],
      ['Босс альянса и раскопки', 'Альянс', 'Для босса проверьте уровень и условие личного вклада. В дорожной карте KMA уровень 3 указан с 7-го дня.', 'У босса недельный цикл. Раскопки запускаются при доступной цели.', 'alliance-boss-excavation'],
      ['Осада нежити', 'R4/R5 после сбора улик', 'Допуск по сложности, более 48 ч в альянсе и менее 72 ч офлайн. Сверьте счётчик улик, ориентир KMA — 300 000.', 'Ориентир перезарядки — 48 ч. Старт и уровень назначают отдельно.', 'undead-siege'],
      ['Гонка за эликсиром', 'R4/R5 подают состав', 'Святилище 15. Альянс из топ-32, существует не менее 7 дней.', 'В обычном цикле запись с понедельника по среду и бой в пятницу. В Рубеже №431 открытие на 21-й день. Матч сверяйте в игре.', 'elixir-scramble'],
      ['Поиск вора', 'Автоматически, лидеров собирают R4/R5', 'Проверьте доступные цели на карте и запас энергии.', 'Ориентир первого окна — день 20–21. По KMA обычно длится 3 дня, повторяется примерно раз в 2–3 недели.', 'thief-hunt'],
      ['Опыт пандемии', 'Автоматически, босса вызывают R4/R5', 'Допуск к боссу зависит от достижений участников на нужной сложности.', 'Примерный цикл — две недели. Старт босса объявляет альянс.', 'pandemic-experience'],
      ['Завоевание каньона', 'Регистрация', 'В данных игры Святилище от 10 и минимум 15 заявок. Условия вашей версии проверяйте в карточке.', 'Пять раундов. В Рубеже №431 открытие на 21-й день, расписание раундов отдельное.', 'canyon-conquest'],
      ['Долина кристальных скоплений', 'Автоматически, игрок выбирает слот', 'Святилище 15. Подтвердите выбранное окно.', 'Сеанс 30 минут. На №431 на снимке от 28 ноября показаны четыре окна, вход закрывается через 20 минут.', 'crystal-valley', 'долина гроздей долина кристаллов'],
    ],
  },
  {
    id: 'kingdom',
    title: 'События королевства и сервера',
    entries: [
      ['Война королевств (KvK / SvS)', 'Автоматически', 'Веха анонса №431 — день 29 по Рубежу.', 'Сначала набор очков, затем отдельный бой за Королевский город. Подтвердите обе даты в карточке.', 'kingdom-war', 'квк свс'],
      ['Королевский переполох', 'Автоматически', 'Святилище 15. Проверьте условие участия альянса и захвата города 6-го уровня.', 'Веха №431 — день 27. Бой длится до 8 часов. Следующее время смотрите в игре.', 'royal-city'],
      ['Король и придворные должности', 'Победитель Королевского переполоха', 'Условия назначений проверяет король.', 'Бонусы действуют по правилам должности. Перед улучшением уточните время назначения.', 'court-posts'],
      ['Скверна короля демонов', 'Автоматически', 'Святилище 8. Подберите отряд фракции, указанной в карточке.', 'Среда и суббота по обычному расписанию. В опубликованной карточке одного из вариантов — до 10 атак. Свой лимит смотрите в игре.', 'demon-king', 'король демонов'],
      ['Бродячий фантом', 'Автоматически', 'Святилище 8. Нужна подходящая цель на карте.', 'Доступен в своё окно. Сверьте время в календаре особых событий.', 'wandering-phantom'],
      ['Лига Экспедиции Возрождения', 'Автоматически', 'Активная Эра Возрождения.', 'Сезонная сетка. В опубликованной схеме 55 дней от начала Эры.', 'kingdom-clash'],
    ],
  },
  {
    id: 'solo',
    title: 'Личные события и ежедневные режимы',
    entries: [
      ['Битва на выживание', 'Автоматически', 'Святилище 7.', 'Шесть раундов по 4 часа. Сравните тему раунда с темой Дуэли.', 'survival-battle'],
      ['Лучший целитель', 'Автоматически', 'Святилище 6.', 'Семь дней подряд, первый цикл ориентировочно с 4-го дня королевства.', 'top-healer'],
      ['Викторина мудрости', 'Автоматически', 'Святилище 6.', 'По воскресеньям. Загляните в особые события, чтобы узнать время.', 'quiz'],
      ['Арена', 'Игрок', 'Ориентир из карты KMA — Святилище 7 для младшей Арены. Для других арен условия свои.', 'На младшей Арене 5 бесплатных боёв в день.', 'arena'],
      ['Экспедиция', 'Игрок', 'Святилище 16.', 'Окна по воскресеньям, вторникам и четвергам. Каждое длится 48 ч.', 'expedition'],
      ['Босс Бездны и босс выходного дня', 'Игрок', 'Проверьте текущий допуск и попытки в карточке.', 'У Бездны свой цикл. Босс выходного дня появляется на выходных.', 'abyss-boss'],
      ['Пиратские сокровища', 'Автоматически', 'Ориентир KMA — королевству не менее 14 дней.', 'Ограниченное пиратское событие на 7 дней. Смотрите текущий анонс.', 'mystic-treasure', 'мистическое сокровище'],
      ['Улучшение снаряжения', 'Автоматически', 'Святилище 6. Привязанные материалы по опубликованным правилам очков не дают.', 'KMA указывает субботу и воскресенье. Проверьте свой календарь и список материалов.', 'hero-building', 'gear upgrade'],
      ['Сезонные события', 'Автоматически', 'Условия из карточки конкретного праздника.', 'Праздничные окна часто длятся около недели.', 'seasonal'],
      ['Рассветный прорыв', 'Игрок', 'Название и доступ сверяйте в клиенте.', 'У KMA указаны три захода по пять уровней. Периодичность не подтверждена.', 'dawn-breakout', 'прорыв рассвета'],
      ['Последний рассвет', 'Автоматически', 'Святилище 5 на молодом королевстве.', 'В первые недели сервера. Награды по порогам общей мощи.', 'final-dawn'],
      ['Путь героя', 'Игрок и альянс', 'Первый порог от 770 000 мощи отряда.', 'Расписание сверяйте в игре. Допуск зависит от сложности.', 'hero-road'],
      ['Испытания и рост героев', 'Игрок', 'Зависит от выбранной ветки.', 'Задания закрываются при обычной прокачке. Перед расходом сверяйте пункт задания.', 'trials-growth'],
      ['Неожиданная встреча и Колесо желаний', 'Игрок', 'Режим открыт и бесплатная попытка доступна.', 'Ориентир — один бесплатный вызов и одна бесплатная монета за день действия события.', 'surprise-encounter'],
      ['Караваны и перехваты', 'Игрок', 'Святилище 10. Межсерверная торговля в Рубеже №431 отмечена на 29-й день.', 'Ежедневные отправки и до четырёх перехватов по опубликованным правилам. Проверьте свой счётчик.', 'caravans'],
      ['Секретные операции и Сокол', 'Игрок', 'Секретные операции и Башня Сокола открываются по уровню Святилища. Ориентиры KMA — 6 и 9 соответственно.', 'Ежедневно. Башня обновляет задания раз в 6 ч.', 'covert-falcon'],
      ['Расширение города и исследование', 'Игрок', 'Ранние уровни Святилища.', 'У расширения одноразовая цепочка из 153 этапов. Копилка простоя заполняется за 8 ч.', 'exploration'],
      ['Эра Возрождения и договор Эры', 'Автоматически', 'Старт по объявлению игры. Ориентир дорожной карты — примерно 136–160-й день королевства.', 'В опубликованном цикле Эра длится 56 дней. Вехи внутри неё считаются с первого дня Эры.', 'era'],
      ['Крысиный рой и Крысиный король', 'Игрок', 'Смотрите требования режима в городе.', 'Оборона башнями внутри Святилища. После волн проверьте ремонт и лекарства.', 'rat-swarm'],
    ],
  },
];

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function link(route, title) {
  const node = element('a', title);
  node.href = '#/' + route;
  return node;
}

function normalize(text) {
  return text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

export function eventMatches(entry, query) {
  const content = normalize(entry.join(' '));
  return normalize(query).trim().split(/\s+/).every(word => content.includes(word));
}

function eventTable(group, entries) {
  const section = element('section');
  section.className = 'home-card';
  const heading = element('h4', group.title);
  heading.id = 'events-' + group.id;
  section.setAttribute('aria-labelledby', heading.id);
  const wrap = element('div');
  wrap.className = 'roadmap-scroll event-scroll';
  wrap.tabIndex = 0;
  wrap.setAttribute('aria-label', group.title + ', таблица с прокруткой');
  const table = element('table');
  table.className = 'roadmap-table event-table';
  const header = table.createTHead().insertRow();
  for (const label of ['Событие', 'Кто запускает', 'Допуск', 'Когда проходит']) {
    const th = element('th', label);
    th.scope = 'col';
    header.append(th);
  }
  const body = table.createTBody();
  for (const [name, trigger, gate, timing, route] of entries) {
    const row = body.insertRow();
    const title = element('th');
    title.scope = 'row';
    title.append(link(route, name));
    row.append(title);
    for (const description of [trigger, gate, timing]) row.insertCell().textContent = description;
  }
  wrap.append(table);
  section.append(heading, wrap);
  return section;
}

function renderDates431(list) {
  for (const [day, { date, items }] of eventDates431()) {
    const label = element('dt');
    const time = element('time', dateFormat.format(date));
    time.dateTime = date.toISOString().slice(0, 10);
    label.append(time, element('small', day + '-й день'));
    const events = element('dd');
    const bullets = element('ul');
    for (const item of items) {
      const bullet = element('li');
      bullet.append(item.route ? link(item.route, item.title) : item.title);
      bullets.append(bullet);
    }
    events.append(bullets);
    list.append(label, events);
  }
}

export function mountEventsCalendar(page, articleTitles) {
  page.append(document.getElementById('events-calendar-template').content.cloneNode(true));
  const get = id => page.querySelector('#' + id);
  const profile = readProfile();
  renderDates431(get('events-431-dates'));
  const week = get('events-week');
  for (const [weekday, phase, plan, routes] of schedule) {
    const card = element('li');
    card.className = 'duel-day-card';
    const guides = element('div');
    guides.className = 'home-actions';
    for (const id of routes) guides.append(link(id, articleTitles.get(id).title));
    const label = element('p', weekday);
    const title = element('h4', phase);
    card.append(label, title, element('p', plan), guides);
    week.append(card);
  }

  const chart = get('events-level-bars');
  for (const [level, names, note] of thresholds) {
    const item = element('li');
    const track = element('meter');
    track.max = 16;
    track.value = level;
    track.setAttribute('aria-label', 'Святилище уровня ' + level);
    const data = element('div');
    data.append(element('strong', names), element('p', note));
    item.append(element('span', String(level)), track, data);
    chart.append(item);
  }

  const input = get('events-search');
  const filter = get('events-filter');
  const results = get('events-catalogue');
  const count = get('events-count');

  for (const group of eventGroups) filter.add(new Option(group.title, group.id));

  function draw() {
    const visible = eventGroups.filter(group => !filter.value || group.id === filter.value);
    const groups = visible.map(group => [group, group.entries.filter(entry => eventMatches(entry, input.value))]);
    count.textContent = 'Найдено событий и режимов: ' + groups.reduce((sum, [, entries]) => sum + entries.length, 0);
    results.replaceChildren(...groups.filter(([, entries]) => entries.length).map(([group, entries]) => eventTable(group, entries)));
    get('events-empty').hidden = results.childElementCount > 0;
  }

  input.addEventListener('input', draw);
  filter.addEventListener('change', draw);
  for (const button of page.querySelectorAll('[data-events-jump]')) {
    button.addEventListener('click', () => {
      const heading = get(button.dataset.eventsJump);
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
  }

  let selectedDay = -1;
  function highlightToday() {
    const today = (serverClock(new Date(), profile.offset).weekday + 1) % schedule.length;
    if (today === selectedDay) return;
    week.children[selectedDay]?.removeAttribute('aria-current');
    week.children[today].setAttribute('aria-current', 'date');
    selectedDay = today;
  }
  draw();
  highlightToday();
  const timer = setInterval(highlightToday, 30000);
  return () => clearInterval(timer);
}

import { days } from '../duel-data.mjs';
import { readProfile, serverClock } from './profile-store.mjs';

const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const localTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
const victoryPoints = [1, 2, 2, 2, 2, 4];

const week = [
  ['Понедельник', 'Ворон', ['Забрать Сокола', 'Потратить энергию, эссенцию и плоды', 'Вернуть отряды со сбора'], '20 000 за Сокола'],
  ['Вторник', 'Строительство', ['Нажать молотки готовых зданий', 'Отправить UR-караваны и провести UR-операции', 'Использовать ускорения и найм выживших'], '165 000 за UR-караван'],
  ['Среда', 'Исследования', ['Открыть сундуки снаряжения Ворона', 'Завершить исследования и использовать свитки', 'Забрать готового Сокола'], '1 336 500 за сундук ур. 7'],
  ['Четверг', 'Герои', ['Потратить фрагменты на основной отряд', 'Использовать найм, значки навыка и противоядие', 'Подготовить Сокола к пятнице'], '16 500 за UR-фрагмент'],
  ['Пятница', 'Войска', ['Завершить тренировку', 'Забрать Сокола', 'При необходимости добрать стройкой и исследованиями'], '192,5 за обученного T10'],
  ['Суббота', 'Финал', ['Открыть «Тему дня»', 'В «Полном развитии II» сверить экономические задачи', 'В «Набеге» следовать плану R4/R5'], 'Два варианта'],
  ['Воскресенье', 'Подготовка', ['Оставить готовые награды Сокола', 'Отправить отряды на сбор к понедельнику', 'Подготовить длинные очереди и прочитать план NEW'], 'Подбор соперника'],
];

const dayTips = [
  'Заранее выполните Сокола и отправьте отряды на клетки ресурсов. Забирайте награды после сброса. Для очков за сбор нужны ресурсы с карты. Перед расходом сундуков эпиграфов проверьте отдельную строку в своей игре, если эта механика уже открылась.',
  'Запустите долгую стройку заранее. Готовое здание подтвердите молотком после сброса. UR-караван приносит очки за отправку. Для секретных операций проверьте качество и действие, которое запросила «Тема дня». Часть строительных ускорений можно оставить до пятницы.',
  'Подготовьте Сокола со вторника. Проверьте, когда закончится длительное исследование, и подведите завершение под среду. Сундуки снаряжения Ворона собирайте всю неделю и открывайте здесь. Если время совпало с «Битвой на выживание», сначала проверьте зачёт в обоих событиях.',
  'Тратьте фрагменты на героев, которых собирались развивать. Найм героя и найм выжившего относятся к разным дням. Значки навыка засчитываются. Ставку 16,5 в калькуляторе взяли из шестого дня как ориентир для четверга, поскольку строка четверга на скриншоте обрезана.',
  'Подготовьте очередь с четверга. Если повышаете уже обученных солдат, проверьте очки небольшой партии в клиенте. Показанная таблица относится к обучению. Сокол, прирост мощи зданий и технологий и профильные ускорения помогают добрать сундук.',
  'Таблица ниже относится к «Полному развитию II». Если открылась тема «Набег на врага», ориентируйтесь на карточку набега и переключите формат в калькуляторе.',
];

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function pointTable(items, heading) {
  const wrap = element('div');
  wrap.className = 'roadmap-scroll';
  const table = element('table');
  table.className = 'roadmap-table duel-table';
  table.append(element('caption', heading));
  const header = table.createTHead().insertRow();
  for (const title of ['Действие и единица', 'Очки за единицу']) {
    const th = element('th', title);
    th.scope = 'col';
    header.append(th);
  }
  const body = table.createTBody();
  for (const [label, points] of items) {
    const row = body.insertRow();
    row.insertCell().textContent = label;
    row.insertCell().textContent = number.format(points);
  }
  wrap.append(table);
  return wrap;
}

export function mountAllianceDuel(page) {
  page.append(document.getElementById('alliance-duel-template').content.cloneNode(true));
  const get = id => page.querySelector('#' + id);
  const weekList = get('duel-week-cards');
  const pointsChart = get('duel-victory-chart');
  const details = get('duel-scores');
  const profile = readProfile();

  for (const [index, [weekday, title, actions, highlight]] of week.entries()) {
    const day = element('li');
    day.className = 'duel-day-card';
    const button = element('button', title);
    button.type = 'button';
    button.dataset.duelJump = index < days.length ? 'duel-phase-' + index : 'duel-preparation-title';
    const list = element('ul');
    for (const action of actions) list.append(element('li', action));
    day.append(element('p', weekday), button, list, element('strong', highlight));
    weekList.append(day);
  }

  for (const [index, score] of victoryPoints.entries()) {
    const line = element('li');
    const bar = element('meter');
    bar.max = 4;
    bar.value = score;
    bar.setAttribute('aria-label', week[index][0] + ', баллов за победу: ' + score);
    line.append(element('span', days[index][0]), bar, element('strong', String(score)));
    pointsChart.append(line);
  }

  for (const [index, [weekday, title, , items]] of days.entries()) {
    const section = element('details');
    section.id = 'duel-phase-' + index;
    section.open = index === 0;
    const phase = index === days.length - 1 ? 'Полное развитие II' : title;
    section.append(
      element('summary', (index + 1) + ' · ' + weekday + ' · ' + phase),
      element('p', dayTips[index]),
      pointTable(items, 'Ставки №431 для этапа «' + phase + '»'),
    );
    details.append(section);
  }

  for (const button of page.querySelectorAll('[data-duel-jump]')) {
    button.addEventListener('click', () => {
      const target = get(button.dataset.duelJump);
      if (target.tagName === 'DETAILS') {
        target.open = true;
        target.querySelector('summary').focus({ preventScroll: true });
      } else {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      target.scrollIntoView({ block: 'start' });
    });
  }

  let setDay = -1;
  function update() {
    const now = new Date();
    const { weekday, nextReset } = serverClock(now, profile.offset);
    const seconds = Math.max(0, Math.floor((nextReset - now.getTime()) / 1000));
    get('duel-countdown').textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(value => String(value).padStart(2, '0')).join(':');
    get('duel-local-time').textContent = localTime.format(nextReset);
    if (weekday === setDay) return;
    setDay = weekday;
    const today = week[weekday];
    const next = (weekday + 1) % week.length;
    get('duel-today').textContent = today[0] + ' · ' + today[1];
    get('duel-next').textContent = week[next][0] + ' · ' + week[next][1];
    for (const [index, card] of Array.from(weekList.children).entries()) {
      if (index === weekday) card.setAttribute('aria-current', 'date');
      else card.removeAttribute('aria-current');
    }
  }
  update();
  const timer = setInterval(update, 1000);
  return () => clearInterval(timer);
}

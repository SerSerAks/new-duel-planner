import { week } from './home.mjs';
import { readProfile, serverClock } from './profile-store.mjs';

const key = 'new-daily-checklist-v2';
const legacyKey = 'new-guide-checklist';
const dayMs = 86400000;
const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

const groups = [
  ['При каждом входе', [
    ['income', 'Заберите доход простоя', 'Копилка Подземелья исследователя заполняется за 8 часов. Заодно соберите ресурсы с производственных зданий.', 'exploration'],
    ['queues', 'Запустите свободные очереди', 'Проверьте строительство, исследования и казармы. В день перед зачётной фазой запланируйте завершение нужной стройки после сброса.', 'sanctuary-priority'],
    ['help', 'Помогите участникам альянса', 'Нажмите «Помощь» и отправьте запросы на свою стройку, исследование и лечение, где это доступно.', 'alliance-system'],
    ['falcon', 'Выполните задания Сокола', 'Новые задания обычно приходят раз в 6 часов. Сначала закройте те, чей таймер скоро истечёт, и оставьте место для следующего обновления.', 'covert-falcon'],
    ['energy', 'Потратьте энергию до заполнения', 'Обычное восстановление останавливается на 120. Для билетов найма охотьтесь на полчища чумных крыс, для плодов Ворона — на скверну.', 'covert-falcon'],
    ['news', 'Проверьте почту и объявления NEW', 'Посмотрите время сбора, регистрацию и распределение по командам. Подтверждённые слоты ищите в #расписание-ивентов в LOLKA.', 'events-calendar'],
  ]],
  ['После игрового сброса', [
    ['duel', 'Откройте «Тему дня» Дуэли', 'Проверьте, какие действия дают очки, прежде чем тратить ускорения, фрагменты или забирать улучшения.', 'alliance-duel'],
    ['falcon-rewards', 'Разберитесь с наградами Сокола', 'Обычно сдаём в дни 1, 3 и 5. Во вторник, четверг и воскресенье готовим задания к следующему зачётному дню. Смотрите «Тему дня» и свободные места в башне.', 'covert-falcon'],
    ['free-pulls', 'Проверьте бесплатный найм и вызовы', 'Посмотрите таймеры найма и бесплатные попытки «Неожиданной встречи» и «Колеса желаний», если они открыты.', 'surprise-encounter'],
    ['stamina', 'Заберите бесплатную энергию', 'Проверьте доступные выдачи и время следующей в своём клиенте игры.'],
    ['arena', 'Сыграйте бесплатные бои Арены', 'Перед боем проверьте состав и оставшиеся попытки. Заберите доступные награды.', 'arena'],
    ['covert', 'Отправьте секретные операции', 'Выберите самую ценную доступную операцию. Проверьте помощь союзникам и перехваты. UR особенно полезны, когда за них дают очки Дуэли.', 'covert-falcon'],
  ]],
  ['В течение дня', [
    ['expedition', 'Пройдите доступную Экспедицию', 'Когда откроется нужная арена, отправьте подходящую фракцию и заберите награды до окончания окна.', 'expedition'],
    ['quests', 'Закройте ежедневные задания', 'Заполните шкалу активности и откройте сундуки вручную. Проверьте задачи главы.'],
    ['donate', 'Внесите вклад в технологии альянса', 'Посмотрите, какая технология отмечена приоритетной. Перед взносом алмазами проверьте цену.', 'alliance-system'],
    ['events', 'Используйте попытки в событиях NEW', 'Проверьте Экспедицию альянса, босса и «Битву охотников». Сверьтесь с объявлением, чтобы сохранить попытки на нужную цель.', 'events-calendar'],
    ['rat-swarm', 'Проверьте оборону после волн крыс', 'Если шло событие, отремонтируйте башни и пополните запас медикаментов.', 'rat-swarm'],
  ]],
  ['Перед выходом', [
    ['overnight', 'Поставьте длинные работы и отправьте отряды на сбор', 'Подберите время окончания под свой следующий вход и «Тему дня» Дуэли.'],
    ['shield', 'Поставьте щит, если идёт боевая фаза', 'Закончите боевые действия заранее и проверьте таймер блокировки щита. Подберите длительность щита до следующего входа.', 'defense'],
    ['garrison', 'Проверьте гарнизон и автосборы', 'При обороне оставьте назначенный отряд в гарнизоне и проверьте, не уйдёт ли он в автосбор.', 'rallies'],
  ]],
  ['Раз в игровую неделю', [
    ['quiz', 'Пройдите «Викторину мудрости»', 'Обычно проходит в воскресенье. Сверьте время и допуск в карточке события.', 'quiz'],
    ['shields', 'Пополните запас щитов перед войной', 'Проверьте наличие щитов в магазине альянса за монеты альянса.', 'resources'],
    ['shop', 'Проверьте магазин альянса после обновления', 'Сверьте таймер магазина. Посмотрите, есть ли нужные фрагменты и воронья эссенция.', 'alliance-system'],
    ['plan', 'Распланируйте Дуэль на неделю', 'Распределите ускорения, стройки, исследования и фрагменты по фазам. В воскресенье подготовьте Сокола на понедельник.', 'alliance-duel'],
  ]],
];

const dailyGroups = groups.slice(0, -1);
const weeklyGroup = groups.at(-1);
const dailyIds = dailyGroups.flatMap(([, tasks]) => tasks.map(([id]) => id));
const weeklyIds = weeklyGroup[1].map(([id]) => id);
const legacyTasks = [['news', 'duel'], ['queues', 'overnight'], ['arena', 'events'], ['garrison', 'shield', 'falcon']];

export function checklistPeriods(realm, clock) {
  const stamp = day => realm + ':' + new Date(day).toISOString().slice(0, 10);
  return { day: stamp(clock.midnight), week: stamp(clock.midnight - clock.weekday * dayMs) };
}

function parseChecklist(raw) {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function migrateLegacy(periods) {
  const legacy = JSON.parse(localStorage.getItem(legacyKey));
  const tasks = legacyTasks.flatMap((ids, i) => Array.isArray(legacy) && legacy[i] === true ? ids : []);
  return { day: { period: periods.day, tasks }, week: null };
}

export function mountChecklist(page) {
  page.append(document.getElementById('daily-template').content.cloneNode(true));
  const get = id => page.querySelector('#' + id);
  const progress = get('daily-progress');
  const weeklyProgress = get('weekly-progress');
  progress.max = dailyIds.length;
  weeklyProgress.max = weeklyIds.length;
  const profile = readProfile();
  let saved = {};
  let periods;
  let activeDay;
  let storageAvailable = true;
  const boxes = new Map();
  const stateFor = kind => saved[kind]?.period === periods[kind] && Array.isArray(saved[kind].tasks)
    ? saved[kind].tasks : [];

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      storageAvailable = false;
    }
  }

  function showProgress() {
    for (const [kind, ids, bar, label] of [
      ['day', dailyIds, progress, 'daily-status'],
      ['week', weeklyIds, weeklyProgress, 'weekly-status'],
    ]) {
      const tasks = stateFor(kind);
      const count = ids.filter(id => tasks.includes(id)).length;
      bar.value = count;
      get(label).textContent = count + ' из ' + ids.length;
      for (const id of ids) boxes.get(id).checked = tasks.includes(id);
    }
    get('daily-storage').textContent = storageAvailable ? '' : 'Браузер не сохранил отметки. Они доступны, пока открыт чек-лист.';
  }

  function update() {
    const clock = serverClock(new Date(), profile.offset);
    periods = checklistPeriods(profile.realm, clock);
    if (!activeDay) {
      try {
        const stored = localStorage.getItem(key);
        saved = stored ? parseChecklist(stored) : migrateLegacy(periods);
        if (!stored) save();
      } catch {
        storageAvailable = false;
      }
    }
    if (activeDay === periods.day) return;
    activeDay = periods.day;
    const [weekday, phase, tip] = week[clock.weekday];
    get('daily-phase').textContent = weekday + ' · ' + phase;
    get('daily-tip').textContent = tip;
    get('daily-reset-time').textContent = 'Следующий расчётный сброс в ' + time.format(clock.nextReset) + ' по местному времени.';
    showProgress();
  }

  function setTasks(kind, tasks) {
    saved[kind] = { period: periods[kind], tasks };
    save();
    showProgress();
  }

  for (const [index, [heading, tasks]] of groups.entries()) {
    const kind = index < dailyGroups.length ? 'day' : 'week';
    const card = document.createElement('section');
    card.className = 'home-card daily-group';
    const title = document.createElement('h3');
    title.textContent = heading;
    const list = document.createElement('ul');
    for (const [id, label, hint, route] of tasks) {
      const item = document.createElement('li');
      const control = document.createElement('label');
      control.className = 'check';
      const input = document.createElement('input');
      input.type = 'checkbox';
      const description = document.createElement('p');
      description.id = 'daily-hint-' + id;
      description.textContent = hint;
      input.setAttribute('aria-describedby', description.id);
      boxes.set(id, input);
      input.addEventListener('change', () => {
        const checked = input.checked;
        update();
        const current = new Set(stateFor(kind));
        if (checked) current.add(id);
        else current.delete(id);
        setTasks(kind, [...current]);
      });
      control.append(input, label);
      item.append(control, description);
      if (route) {
        const link = document.createElement('a');
        link.href = '#/' + route;
        link.textContent = 'Гайд';
        link.setAttribute('aria-label', 'Гайд — ' + label);
        item.append(link);
      }
      list.append(item);
    }
    card.append(title, list);
    get('daily-groups').append(card);
  }

  get('daily-clear').addEventListener('click', () => {
    update();
    setTasks('day', []);
  });
  get('weekly-clear').addEventListener('click', () => {
    update();
    setTasks('week', []);
  });
  function sync(event) {
    if (event.key !== key && event.key !== null) return;
    saved = parseChecklist(event.newValue);
    update();
    showProgress();
  }

  update();
  const timer = setInterval(update, 1000);
  window.addEventListener('storage', sync);
  return () => {
    clearInterval(timer);
    window.removeEventListener('storage', sync);
  };
}

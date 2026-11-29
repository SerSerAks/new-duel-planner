import { week } from './home.mjs';
import { readProfile, serverClock } from './profile-store.mjs';

const key = 'new-daily-checklist-v2';
const legacyKey = 'new-guide-checklist';
const dayMs = 86400000;
const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

const groups = [
  ['day', 'При каждом входе', [
    ['income', 'Заберите доход простоя', 'Копилка Подземелья исследователя заполняется за 8 часов. Заберите и ресурсы с построек. Мастерская противоядия копит выработку примерно от 8 до 12 часов, в зависимости от уровня.', 'exploration'],
    ['queues', 'Запустите свободные очереди', 'Проверьте строительство, исследования и казармы. Вторую очередь исследований даёт второй верстак, доступный со Святилища 9. В день перед зачётной фазой запланируйте завершение нужной стройки после сброса.', 'sanctuary-priority'],
    ['help', 'Помогите участникам альянса', 'Нажмите «Помощь» и отправьте запросы на свою стройку, исследование и лечение, где это доступно. За первые 100 помощей в день начисляются монеты альянса и очки чести.', 'alliance-system'],
    ['falcon', 'Выполните задания Сокола', 'Новые задания обычно приходят раз в 6 часов. Часть заданий обходится без затрат энергии. У обычного невыполненного задания есть до 8 часов. В дни 2 и 4 Дуэли и в воскресенье оставляйте готовые награды на следующий зачётный день, пока хватает места.', 'covert-falcon'],
    ['energy', 'Потратьте энергию до заполнения', 'Обычное восстановление останавливается на 120. Для билетов найма охотьтесь на полчища чумных крыс, для плодов Ворона — на скверну. Во время «Поиска вора» золотые воры также дают монеты льва.', 'covert-falcon'],
    ['news', 'Проверьте почту и объявления NEW', 'Посмотрите время сбора, регистрацию и распределение по командам. Подтверждённые слоты ищите в #расписание-ивентов в LOLKA.', 'events-calendar'],
  ]],
  ['day', 'После игрового сброса', [
    ['duel', 'Откройте «Тему дня» Дуэли', 'Проверьте, какие действия дают очки, прежде чем тратить ускорения, фрагменты или забирать улучшения.', 'alliance-duel'],
    ['falcon-rewards', 'Разберитесь с наградами Сокола', 'Обычно сдаём в дни 1, 3 и 5. Во вторник, четверг и воскресенье готовим задания к следующему зачётному дню. На присланных экранах NEW одно задание давало 20 000 очков в дни 1, 3 и 5. Перед сдачей проверьте начисление в своей «Теме дня».', 'covert-falcon'],
    ['free-pulls', 'Проверьте бесплатный найм и вызовы', 'Когда режимы открыты, заберите бесплатный вызов «Неожиданной встречи» и монету «Колеса желаний». У каждого пула найма свой таймер бесплатной попытки.', 'surprise-encounter'],
    ['stamina', 'Заберите бесплатную энергию', 'Проверьте обе дневные выдачи. Вторая доступна через 4 часа после первой. Точное время покажет игра.'],
    ['arena', 'Сыграйте бесплатные бои Арены', 'На младшей Арене 5 бесплатных боёв. Победа даёт 50 000 противоядия, поражение — 25 000. Пять побед дают 250 000.', 'arena'],
    ['covert', 'Отправьте секретные операции', 'Выберите самую ценную доступную операцию. Каждый день можно 5 раз помочь союзникам и 5 раз перехватить чужую операцию. Выбирайте самые ценные. Ориентир за помощь или перехват — десятая часть основной награды. UR особенно полезны, когда за них дают очки Дуэли.', 'covert-falcon'],
  ]],
  ['day', 'В течение дня', [
    ['expedition', 'Пройдите доступную Экспедицию', 'Доступна со Святилища 16. Окна открываются по воскресеньям, вторникам и четвергам на 48 часов. Выберите отряд нужной фракции и заберите награды до закрытия.', 'expedition'],
    ['quests', 'Закройте ежедневные задания', 'Доведите активность до 100 и откройте сундук вручную. Проверьте задачи главы.'],
    ['donate', 'Внесите вклад в технологии альянса', 'Посмотрите, какая технология отмечена приоритетной. Взносы алмазами дорожают: 2 за первый, 50 за 25-й, 650 за все 25. Алмазные взносы по желанию.', 'alliance-system'],
    ['events', 'Используйте попытки в событиях NEW', 'В Экспедиции альянса сохраните 3 попытки для самого высокого открытого лагеря. По боссу сделайте хотя бы один удар ради попытки получить награду. На «Битву охотников» заходите по объявлению R4/R5.', 'events-calendar'],
    ['rat-swarm', 'Проверьте оборону после волн крыс', 'Если шло событие, отремонтируйте башни и пополните запас медикаментов.', 'rat-swarm'],
  ]],
  ['day', 'Перед выходом', [
    ['overnight', 'Поставьте длинные работы и отправьте отряды на сбор', 'Подберите время окончания под свой следующий вход и «Тему дня» Дуэли.'],
    ['shield', 'Поставьте щит, если идёт боевая фаза', 'После боевого действия щит блокируется на 15 минут. Закончите разведку, сборы и подкрепления заранее и проверьте в игре, что блокировка прошла. Подберите длительность щита до следующего входа.', 'defense'],
    ['garrison', 'Проверьте гарнизон и автосборы', 'При обороне оставьте назначенный отряд в гарнизоне и проверьте, не уйдёт ли он в автосбор.', 'rallies'],
  ]],
  ['week', 'Раз в игровую неделю', [
    ['quiz', 'Пройдите «Викторину мудрости»', 'Обычно в воскресенье со Святилища 6. За 15 вопросов дают 75–150 алмазов (5 за неверный ответ, 10 за верный). Дополнительные награды идут за 1, 3, 5, 7 и 10 верных ответов.', 'quiz'],
    ['shields', 'Пополните запас щитов перед войной', 'Проверьте магазин альянса и купите щиты за монеты альянса, если требуется пополнить запас.', 'resources'],
    ['shop', 'Проверьте магазин альянса после обновления', 'После обновления проверьте универсальные UR-фрагменты и воронью эссенцию. KMA указывает понедельник как ориентир. Точное время смотрите по таймеру магазина.', 'alliance-system'],
    ['plan', 'Распланируйте Дуэль на неделю', 'Распределите ускорения, стройки, исследования и фрагменты по фазам. В воскресенье подготовьте Сокола на понедельник.', 'alliance-duel'],
  ]],
  ['habits', 'Постоянные правила', [
    ['save-supplies', 'Не открывайте уровневые запасы заранее', 'Выплата зависит от уровня Святилища на момент открытия. Между уровнями 1 и 35 противоядие в таких ящиках растёт примерно в 57 раз, обычные ресурсы — почти в 3 раза.', 'resources'],
    ['shield-lock', 'Оставляйте 15 минут до установки щита', 'Разведка, атаки и подкрепления могут заблокировать щит. Проверьте таймер и активируйте щит сразу после окончания блокировки.', 'defense'],
    ['no-arena-spend', 'Ограничьтесь бесплатными попытками Арены', 'Цена дополнительных боёв растёт от 100 до 500 алмазов, а награда за бой остаётся прежней.', 'arena'],
  ]],
];

const taskIds = kind => groups.filter(group => group[0] === kind)
  .flatMap(([, , tasks]) => tasks.map(([id]) => id));
const dailyIds = taskIds('day');
const weeklyIds = taskIds('week');
const habitIds = taskIds('habits');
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
    const habits = stateFor('habits');
    for (const id of habitIds) boxes.get(id).checked = habits.includes(id);
    get('daily-storage').textContent = storageAvailable ? '' : 'Браузер не сохранил отметки. Они доступны, пока открыт чек-лист.';
  }

  function update() {
    const clock = serverClock(new Date(), profile.offset);
    periods = { ...checklistPeriods(profile.realm, clock), habits: profile.realm };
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

  for (const [kind, heading, tasks] of groups) {
    const card = document.createElement('section');
    card.className = 'home-card daily-group';
    if (kind !== 'day') card.classList.add('daily-group-wide');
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
    card.append(title);
    if (kind === 'week') card.append(document.getElementById('daily-week-template').content.cloneNode(true));
    if (kind === 'habits') {
      const note = document.createElement('p');
      note.className = 'home-muted';
      note.textContent = 'Эти три отметки сохраняются отдельно от дневных и недельных.';
      card.append(note);
    }
    card.append(list);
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

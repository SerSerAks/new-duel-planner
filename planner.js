'use strict';

const falcon = ['Сданные задания Сокола', 20000];
const purchase = ['Алмазы из приобретённых наборов', 30];
const skillBadge = ['Значки навыка', 16.5];
const antitoxin = ['Противоядие, порции по 660', 1.6];
const raven = [['Воронья эссенция', 4125], ['Вороний плод', 4.9]];
const gathering = [['Зерно, порции по 100', 8.2], ['Древесина, порции по 100', 8.2], ['Травы, порции по 60', 8.2]];
const buildingPower = ['Прирост мощности зданий', 18];
const building = [buildingPower, ['Ускорения строительства, мин', 100]];
const techPower = ['Прирост технологической мощи', 19];
const research = [techPower, ['Ускорения исследований, мин', 100]];
const training = ['Ускорения тренировки, мин', 100];
const caravans = [['Отправленные UR-караваны', 165000], ['Секретные операции UR', 123750], ['Нанятые выжившие', 2475]];
const heroes = [['Найм героев, раз', 3000], ['Фрагменты UR', 16500], ['Фрагменты SSR', 5775], ['Фрагменты SR', 1650]];
const chests = [1815, 5445, 16500, 49500, 148500, 445500, 1336500].map((points, i) => ['Сундуки снаряжения Ворона, ур. ' + (i + 1), points]);
const troops = Array.from({ length: 10 }, (_, i) => ['Обученные солдаты, ур. ' + (i + 1), 35 + 17.5 * i]);

const days = [
  ['Пн', 'Ворон', 'С вечера воскресенья оставьте награды Сокола и отправьте отряды на сбор с возвращением после смены этапа.', [falcon, ...raven, ['Потраченная энергия', 247.5], antitoxin, ...gathering, purchase]],
  ['Вт', 'Строительство', 'Запустите длинные стройки заранее. Готовые здания оставьте с молотком до вторника. Проверьте, есть ли UR-караваны и операции.', [...building, ...caravans, purchase]],
  ['Ср', 'Исследования', 'Подготовьте Сокола со вторника. Сундуки Ворона, свитки и ускорения исследований оставьте до среды.', [falcon, ...research, ['Свитки обучения', 495], ...chests, purchase]],
  ['Чт', 'Герои', 'Оставьте найм и фрагменты героев до четверга. Вечером подготовьте Сокола и запустите тренировку с окончанием в пятницу.', [...heroes, antitoxin, skillBadge, purchase]],
  ['Пт', 'Войска', 'Заберите Сокола и завершите тренировку. Здесь также идут в зачёт стройки, исследования и их ускорения.', [falcon, training, ...troops, ...building, ...research, purchase]],
  ['Сб', 'Финал', 'Расчёт для этапа «Полное развитие II». Если в игре другая тема финала, сверьте её условия перед тратами.', [...caravans, ...heroes, skillBadge, ...raven, antitoxin, ...gathering, ...building, ...research, training, ['Ускорения лечения, мин', 100], purchase]],
];

const $ = id => document.getElementById(id);
const storageKey = 'new-duel-planner-v1';
const maxValue = 100000000;
const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const text = value => format.format(value);
const quantity = value => Math.min(maxValue, Math.max(0, Math.floor(Number(value) || 0)));
const pointTenths = (items, amounts) => items.reduce((sum, [, rate], i) => sum + quantity(amounts[i]) * Math.round(rate * 10), 0);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return days.map(([, , , items], i) => ({
      target: quantity(saved?.[i]?.target),
      amounts: items.map((_, index) => quantity(saved?.[i]?.amounts?.[index])),
    }));
  } catch {
    return days.map(([, , , items]) => ({ target: 0, amounts: items.map(() => 0) }));
  }
}

class Planner {
  constructor() {
    this.plans = load();
    this.day = 0;
    this.buttons = days.map(([weekday, title], i) => {
      const button = document.createElement('button');
      button.className = 'day';
      button.type = 'button';
      const caption = document.createElement('span');
      caption.textContent = weekday;
      button.append(caption, title);
      button.addEventListener('click', () => this.select(i));
      return button;
    });
    $('days').replaceChildren(...this.buttons);

    $('final-mode').addEventListener('change', () => this.select(this.day));
    $('actions').addEventListener('submit', event => event.preventDefault());
    $('target').addEventListener('input', event => {
      this.plans[this.day].target = quantity(event.target.value);
      this.update();
    });
    $('target').addEventListener('change', event => {
      event.target.value = this.plans[this.day].target || '';
    });
    $('clear').addEventListener('click', () => {
      const plan = this.plans[this.day];
      plan.target = 0;
      plan.amounts.fill(0);
      this.select(this.day);
      this.save();
    });
    this.select(0);
  }

  select(day) {
    this.day = day;
    this.buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === day)));
    const [weekday, title, preparation, actions] = days[day];
    const plan = this.plans[day];
    const isFinal = day === days.length - 1;
    const isRaid = isFinal && this.raidSelected();
    $('final-options').hidden = !isFinal;
    $('raid-summary').hidden = !isRaid;
    $('fields-head').hidden = isRaid;
    $('actions').hidden = isRaid;
    $('goal').hidden = isRaid;
    $('clear').hidden = isRaid;
    $('day-title').textContent = weekday + ' / ' + title;
    $('preparation').textContent = isRaid
      ? 'Сверьте список задач и их ставки прямо в «Теме дня» набега.'
      : preparation;
    $('target').value = plan.target || '';
    $('actions').replaceChildren(...(isRaid ? [] : actions).map(([name, rate], i) => {
      const row = document.createElement('label');
      row.className = 'field';
      const nameplate = document.createElement('span');
      const details = document.createElement('small');
      details.textContent = text(rate) + ' очк. за ед.';
      nameplate.append(name, details);
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = String(maxValue);
      input.step = '1';
      input.inputMode = 'numeric';
      input.setAttribute('aria-label', name);
      input.placeholder = '0';
      input.value = plan.amounts[i] || '';
      input.addEventListener('input', () => {
        plan.amounts[i] = quantity(input.value);
        this.update();
      });
      input.addEventListener('change', () => {
        input.value = plan.amounts[i] || '';
      });
      row.append(nameplate, input);
      return row;
    }));
    this.renderScore();
  }

  update() {
    this.renderScore();
    this.save();
  }

  save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.plans));
    } catch {
      $('saving').textContent = 'Браузер не разрешил сохранить ввод.';
    }
  }

  raidSelected() {
    return $('final-mode').value === 'raid';
  }

  renderScore() {
    const scores = days.map(([, , , items], i) => pointTenths(items, this.plans[i].amounts));
    const raid = this.raidSelected();
    const quietDays = raid ? scores.slice(0, -1) : scores;
    const score = scores[this.day];
    const target = this.plans[this.day].target * 10;
    $('points').textContent = raid && this.day === days.length - 1 ? '—' : text(score / 10);
    $('total-label').textContent = raid ? 'Запланировано за дни 1–5' : 'Запланировано за неделю';
    $('total').textContent = text(quietDays.reduce((sum, value) => sum + value, 0) / 10);
    $('progress').hidden = !target;
    $('progress').max = target || 1;
    $('progress').value = Math.min(score, target);
    $('difference').textContent = !target ? '' : score >= target ? 'Цель достигнута' : 'До цели ' + text((target - score) / 10) + ' очк.';
    $('clear').disabled = !target && !this.plans[this.day].amounts.some(Boolean);
  }
}

new Planner();

import { byId, capacity, evaluate, factions, heroes, presets, restore, roles } from './model.mjs';

const key = 'new-squad-builder-v1';
const get = id => document.getElementById(id);
const format = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const filters = ['search', 'faction', 'role'].map(get);
let state = load();
let draggedHero = null;

function load() {
  try {
    return restore(JSON.parse(localStorage.getItem(key)));
  } catch {
    return restore();
  }
}

function commit(message) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    message += ' Сохранение в браузере недоступно.';
  }
  render();
  get('status').textContent = message;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function locate(id) {
  for (const group of Object.keys(capacity)) {
    const index = state[group].indexOf(id);
    if (index >= 0) return { group, index };
  }
  return null;
}

function add(id) {
  if (locate(id)) return;
  const requested = document.querySelector('input[name=destination]:checked').value;
  const group = requested === 'auto' ? (state.squad.includes(null) ? 'squad' : 'bench') : requested;
  const index = state[group].indexOf(null);
  if (index < 0) {
    get('status').textContent = 'В выбранной группе нет свободных мест.';
    return;
  }
  state[group][index] = id;
  commit('Добавлен герой: ' + byId.get(id).name + '.');
}

function onDrag(button, id) {
  button.draggable = true;
  button.addEventListener('dragstart', event => {
    draggedHero = id;
    event.dataTransfer.effectAllowed = 'copyMove';
    event.dataTransfer.setData('text/plain', id);
  });
  button.addEventListener('dragend', () => {
    draggedHero = null;
  });
}

function drop(group, index, id) {
  const origin = locate(id);
  const existing = state[group][index];
  if (existing === id) return;
  if (origin) state[origin.group][origin.index] = existing;
  state[group][index] = id;
  commit('Размещён герой: ' + byId.get(id).name + '.');
}

function slot(group, id, index) {
  const item = element('li', 'slot' + (id ? ' filled' : ''));
  if (id) {
    const hero = byId.get(id);
    const button = element('button', 'slot-button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Убрать героя: ' + hero.name);
    button.append(
      element('strong', 'slot-name', hero.name),
      element('span', 'slot-role', roles[hero.role].name),
    );
    item.dataset.faction = hero.faction;
    button.addEventListener('click', () => {
      state[group][index] = null;
      commit('Убран герой: ' + hero.name + '.');
      get('search').focus();
    });
    onDrag(button, id);
    item.append(button);
  } else {
    item.append(element('span', 'vacant', 'Место ' + (index + 1)));
  }

  item.addEventListener('dragover', event => {
    if (!draggedHero) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = locate(draggedHero) ? 'move' : 'copy';
    item.classList.add('targeted');
  });
  item.addEventListener('dragleave', () => item.classList.remove('targeted'));
  item.addEventListener('drop', event => {
    if (!draggedHero) return;
    event.preventDefault();
    item.classList.remove('targeted');
    drop(group, index, draggedHero);
    draggedHero = null;
  });
  return item;
}

function heroCard(hero) {
  const used = locate(hero.id);
  const item = element('li', 'hero');
  item.dataset.faction = hero.faction;
  const button = element('button', 'hero-button');
  button.type = 'button';
  button.disabled = Boolean(used);
  const initials = hero.name.split(' ').map(word => word[0]).join('').slice(0, 2);
  const crest = element('span', 'crest', initials);
  crest.setAttribute('aria-hidden', 'true');
  const name = element('strong', 'hero-name', hero.name);
  const description = element('span', 'hero-info', factions[hero.faction] + ' · ' + roles[hero.role].name);
  const badge = element('span', 'hero-rarity', hero.rarity + (hero.tier ? ' · рейтинг ' + hero.tier : ''));
  const info = element('span', 'hero-text');
  info.append(name, description, badge);
  button.append(crest, info);
  if (used) info.append(element('span', 'occupied', used.group === 'squad' ? 'В отряде' : 'В резерве'));
  else {
    button.addEventListener('click', () => {
      add(hero.id);
      if (locate(hero.id)) get('search').focus();
    });
    onDrag(button, hero.id);
  }
  item.append(button);
  return item;
}

const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
function renderCatalogue() {
  const [search, faction, role] = filters.map(input => input.value);
  const query = normalize(search);
  const shown = heroes.filter(hero => (
    (normalize(hero.name).includes(query) || hero.id.includes(query)) &&
    (!faction || faction === hero.faction) &&
    (!role || role === roles[hero.role].group)
  ));
  get('catalogue-count').textContent = 'Показано ' + shown.length + ' из ' + heroes.length;
  get('heroes').replaceChildren(...(shown.length ? shown.map(heroCard) : [
    element('li', 'no-results', 'По этим фильтрам герои не найдены.'),
  ]));
}

function render() {
  for (const [group, limit] of Object.entries(capacity)) {
    get(group + '-count').textContent = state[group].filter(Boolean).length + ' / ' + limit;
    get(group).replaceChildren(...state[group].map((id, index) => slot(group, id, index)));
  }
  get('clear').disabled = !state.squad.some(Boolean) && !state.bench.some(Boolean);
  const report = evaluate(state);
  get('bonus').textContent = '+' + report.bonus + '%';
  get('score').textContent = report.score;
  for (const metric of ['survival', 'damage']) {
    get(metric).textContent = format.format(report[metric]);
    get(metric + '-meter').value = report[metric];
  }

  const distribution = Object.entries(report.counts)
    .filter(([, count]) => count > 0)
    .map(([faction, count]) => factions[faction] + ' × ' + count);
  const rolesText = 'Танки ' + report.balance.tank + ' · Урон ' + report.balance.damage + ' · Поддержка ' + report.balance.support;
  get('distribution').textContent = distribution.length ? distribution.join(' · ') + '\n' + rolesText : rolesText;

  const notes = [];
  if (report.size < 5) notes.push('Свободных мест в отряде: ' + (5 - report.size) + '. Бонус фракции появится при полном составе.');
  else {
    if (report.balance.tank < 2) notes.push('Танков мало. Попробуйте поставить двух танков на переднюю линию.');
    if (report.balance.tank >= 3) notes.push('Три танка или больше. Такой состав в модели выигрывает в выживаемости.');
    if (!report.balance.damage) notes.push('Добавьте героя урона, если отряду не хватает атаки.');
    if (report.bonus === 20) notes.push('Максимальный бонус фракции: +20% к здоровью, атаке и защите.');
    else {
      const [top] = Object.entries(report.counts).sort((a, b) => b[1] - a[1])[0];
      notes.push('Для максимального бонуса можно собрать пять героев фракции «' + factions[top] + '».');
    }
    if (!state.squad.includes('arthur')) notes.push('Для сравнения попробуйте Артура на передней линии.');
  }
  if (!report.reserve) notes.push('Резерв пока пуст. Подходящий герой UR даёт отряду бонус.');
  else {
    notes.push('Модель учитывает резерв один раз: +20% к здоровью, атаке и защите и +10% к скорости перезарядки навыков. Индекс учитывает только бонус к характеристикам.');
    if (report.reserve > 1) notes.push('Сложение бонусов нескольких резервистов требует подтверждения.');
  }
  get('notes').replaceChildren(...notes.map(note => element('li', '', note)));
  renderCatalogue();
}

for (const preset of presets) {
  const button = element('button', 'chip', preset.label);
  button.type = 'button';
  button.addEventListener('click', () => {
    state = restore(preset);
    commit('Загружен состав: ' + preset.label + '.');
  });
  get('presets').append(button);
}
get('clear').addEventListener('click', () => {
  state = restore();
  commit('Состав очищен.');
  get('search').focus();
});
for (const input of filters) input.addEventListener('input', renderCatalogue);
render();

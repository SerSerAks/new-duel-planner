import { days } from '../duel-data.mjs';
import { byId, factions } from '../squad-builder/model.mjs';
import { create } from './guide-layout.mjs';
import { guideCharts } from './guide-charts.mjs';
import { guideFlows } from './guide-flows.mjs';
import { guideLineups } from './guide-lineups.mjs';
import { guideMaps } from './guide-maps.mjs';
import { timelineFor, milestone431 } from './new-server.mjs?v=guides-expanded-1';
import { readProfile } from './profile-store.mjs';

const svgNS = 'http://www.w3.org/2000/svg';
const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

function svgNode(tag, attrs) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
  return element;
}

function pointOutside(from, to, padX, padY) {
  const dx = to[1] - from[1];
  const dy = to[2] - from[2];
  const fraction = Math.min(.42, padX / Math.abs(dx), padY / Math.abs(dy));
  return [from[1] + dx * fraction, from[2] + dy * fraction];
}

function mapFigure([title, caption, nodes, edges, focus]) {
  const figure = create('figure', 'new-map guide-visual');
  const field = create('div', 'map-field');
  field.dataset.dense = String(nodes.length > 7);
  const lines = svgNode('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const connections = create('ul', 'map-connections');
  for (const [start, finish, label, dashed] of edges) {
    const a = pointOutside(nodes[start], nodes[finish], 12, 6);
    const b = pointOutside(nodes[finish], nodes[start], 13, 7);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const distance = Math.hypot(dx, dy);
    const size = Math.min(2.1, distance / 4);
    const ux = dx / distance * size;
    const uy = dy / distance * size;
    const stroke = svgNode('path', { d: 'M ' + a.join(',') + ' L ' + b.join(','), 'vector-effect': 'non-scaling-stroke' });
    if (dashed) stroke.setAttribute('stroke-dasharray', '5 4');
    const arrow = svgNode('path', {
      d: `M ${b[0] - ux + uy * .6},${b[1] - uy - ux * .6} L ${b.join(',')} L ${b[0] - ux - uy * .6},${b[1] - uy + ux * .6}`,
      'vector-effect': 'non-scaling-stroke',
    });
    lines.append(stroke, arrow);
    if (label) connections.append(create('li', '', nodes[start][0] + ' → ' + nodes[finish][0] + ' · ' + label));
  }
  const markers = create('ul', 'map-nodes');
  for (const [index, [name, x, y, detail]] of nodes.entries()) {
    const marker = create('li', index === focus ? 'map-node map-focus' : 'map-node');
    marker.style.left = x + '%';
    marker.style.top = y + '%';
    marker.append(create('strong', '', name));
    if (detail) marker.append(create('small', '', detail));
    markers.append(marker);
  }
  field.append(lines, markers);
  figure.append(create('figcaption', '', title), field, create('p', 'home-muted', caption));
  if (connections.childElementCount) figure.append(connections);
  return figure;
}

function chartFigure([title, unit, rows]) {
  const figure = create('figure', 'guide-visual visual-chart');
  const max = Math.max(1, ...rows.map(([, value]) => value));
  const list = create('ul', 'visual-bars');
  for (const [label, value] of rows) {
    const item = create('li');
    const track = create('div', 'visual-track');
    const bar = create('div', 'visual-value');
    track.setAttribute('aria-hidden', 'true');
    bar.style.width = value / max * 100 + '%';
    track.append(bar);
    item.append(create('span', 'visual-label', label), create('strong', '', format.format(value)), track);
    if (value === max) item.className = 'visual-maximum';
    list.append(item);
  }
  const caption = create('figcaption', '', title);
  if (unit) caption.append(create('small', '', unit));
  figure.append(caption, list);
  return figure;
}

function flowFigure([title, steps]) {
  const figure = create('figure', 'guide-visual visual-flow');
  const list = create('ol');
  for (const [index, step] of steps.entries()) {
    const item = create('li');
    const number = create('span', 'visual-step-number', String(index + 1));
    number.setAttribute('aria-hidden', 'true');
    item.append(number, document.createTextNode(step));
    list.append(item);
  }
  figure.append(create('figcaption', '', title), list);
  return figure;
}

function lineupFigure([title, ids, labels, alternatives]) {
  const figure = create('figure', 'guide-visual visual-lineup');
  const list = create('ul');
  for (const [index, id] of ids.entries()) {
    const hero = byId.get(id);
    const item = create('li');
    item.dataset.faction = hero.faction;
    item.append(create('small', '', factions[hero.faction] + ' · ' + hero.rarity),
      create('strong', '', hero.name), create('span', '', labels[index]));
    list.append(item);
  }
  figure.append(create('figcaption', '', title), list);
  if (alternatives.length) figure.append(create('p', 'home-muted', 'Варианты замены: ' + alternatives.map(id => byId.get(id).name).join(', ')));
  return figure;
}

function chartsFor(id) {
  const charts = guideCharts.get(id) ?? [];
  if (id === 'alliance-duel') {
    const actions = days.map(([day, phase, , values], index) => {
      const phaseName = index === 5 ? 'Полное развитие II' : phase;
      const items = index === 4 ? values.filter(([label]) => label.startsWith('Обученные солдаты')) : values;
      return [day + ' · ' + phaseName + ' · очки за действие', 'по таблицам №431', items.toSorted((a, b) => b[1] - a[1])];
    });
    return [...charts, ...actions];
  }
  if (id === 'new-server') {
    const { opened, realm } = readProfile();
    if (realm !== '431') return charts;
    const rows = timelineFor(opened, realm)
      .filter(item => item.kind === 'hero' && item.certainty === milestone431)
      .map(item => [item.title, item.first]);
    if (rows.length) return [['Геройские вехи на Рубеже №431', 'день королевства', rows]];
  }
  return charts;
}

export function mountGuideMaps(page, id) {
  const maps = guideMaps[id];
  if (!maps) return;
  const block = create('section', 'map-group');
  block.setAttribute('aria-label', 'Схемы');
  block.append(...maps.map(mapFigure));
  page.append(block);
}

export function mountGuideVisuals(page, id) {
  const charts = chartsFor(id);
  const flows = guideFlows.get(id) ?? [];
  const lineup = guideLineups[id];
  if (!charts.length && !flows.length && !lineup) return;
  const section = create('section', 'visual-group');
  const title = create('h3', '', 'Графики, порядок действий и составы');
  title.tabIndex = -1;
  const jump = create('button', 'reset guide-visual-jump', 'К графикам и пошаговым схемам');
  jump.type = 'button';
  jump.addEventListener('click', () => {
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: 'start' });
  });
  page.querySelector('.summary').after(jump);
  section.append(title, ...flows.map(flowFigure));
  if (lineup) section.append(lineupFigure(lineup));
  if (charts.length >= 4) {
    const details = create('details', 'chart-expand');
    details.append(create('summary', '', 'Графики · ' + charts.length), ...charts.map(chartFigure));
    section.append(details);
  } else {
    section.append(...charts.map(chartFigure));
  }
  const note = create('p', 'home-muted', 'Схемы поясняют механику. Значения для конкретного матча, режима и королевства сверяйте с карточкой игры. ');
  const source = create('a', '', 'Справка KMA');
  source.href = 'https://kma-alliance.github.io/#/' + id;
  note.append(source);
  section.append(note);
  page.append(section);
}

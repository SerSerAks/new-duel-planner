import { create } from './guide-layout.mjs';
import { diagrams, posters } from './poster-data.mjs?v=posters-1';
import { quickEventPosters } from './quick-event-data.mjs?v=duel-illustrated-1';
import { byId as heroById } from '../squad-builder/model.mjs';

const skillPosterIds = [
  'marlena', 'zoya', 'arthur', 'daskal', 'harper', 'red-lady', 'cynthia', 'louis',
  'shadow', 'bell', 'ulfrid', 'billy', 'joker', 'annie', 'nicole',
];

function link(text, href) {
  const anchor = create('a', '', text);
  anchor.href = href;
  return anchor;
}

function transcript(line) {
  if (line.startsWith('>')) return diagrams[line.slice(1)][2];
  if (line.startsWith('*')) return line.slice(1).split('|').slice(1).join('. ');
  return line.slice(1).replaceAll('|', ' · ');
}

function posterCard(poster) {
  const url = './assets/posters/' + poster.id + '.png' + (poster.illustrated ? '?v=duel-illustrated-1' : '');
  const card = create('li', 'poster-card');
  const picture = link('', url);
  picture.className = 'poster-preview';
  picture.target = '_blank';
  picture.rel = 'noopener';
  picture.setAttribute('aria-label', 'Открыть памятку «' + poster.title + '» в полном размере');
  const image = create('img', '');
  image.src = url;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.alt = poster.title + ' — ' + poster.subtitle;
  picture.append(image);

  const content = create('div', 'poster-card-content');
  const heading = create('h4', '', poster.title);
  const actions = create('div', 'poster-card-links');
  const download = link('Скачать PNG', url);
  download.download = 'new-' + poster.id + '.png';
  download.setAttribute('aria-label', 'Скачать памятку «' + poster.title + '» в PNG');
  actions.append(download);
  if (poster.source) {
    const source = link('Источник', 'https://madmoo.gg' + poster.source);
    source.setAttribute('aria-label', 'Источник памятки «' + poster.title + '»');
    actions.append(source);
  }

  content.append(heading, actions);
  if (poster.lines?.length) {
    const text = create('details', 'poster-transcript');
    text.append(create('summary', '', 'Текст памятки'));
    const lines = create('ul', 'poster-transcript-lines');
    for (const line of poster.lines) lines.append(create('li', '', transcript(line)));
    text.append(lines);
    content.append(text);
  }
  card.append(picture, content);
  return card;
}

export function mountHeroSkillPosters(page) {
  const section = create('section', 'guide-posters hero-skill-posters');
  const heading = create('h3', '', 'Порядок прокачки навыков');
  heading.id = 'hero-skills-title';
  section.setAttribute('aria-labelledby', heading.id);
  const hint = create('p', 'article-copy', 'Начните с шага 1 и доведите четыре навыка до указанного уровня. Дальше идите по номерам шагов. Нажмите на баннер, чтобы открыть его в полном размере.');
  const card = create('div', 'poster-card');
  const frame = create('div', 'hero-skill-frame');
  const loading = create('p', 'hero-skill-loading');
  loading.setAttribute('role', 'status');
  const picture = create('a', 'poster-preview');
  picture.target = '_blank';
  picture.rel = 'noopener';
  frame.append(picture, loading);

  const content = create('div', 'poster-card-content');
  const status = create('h4', 'hero-skill-position');
  status.setAttribute('aria-live', 'polite');
  const controls = create('div', 'hero-skill-controls');
  const previous = create('button', '', '← Назад');
  const next = create('button', '', 'Дальше →');
  previous.type = 'button';
  next.type = 'button';
  const download = create('a', '', 'Скачать PNG');
  controls.append(previous, download, next);
  content.append(status, controls);
  card.append(frame, content);

  let index = 0;
  const previews = new Map();
  function loadPreview(position, priority) {
    if (previews.has(position)) return previews.get(position);

    const id = skillPosterIds[position];
    const image = create('img', '');
    image.width = 1600;
    image.height = 1000;
    image.fetchPriority = priority;
    image.alt = heroById.get(id).name + ' — порядок прокачки навыков и целевые уровни';
    image.src = './assets/hero-skills/' + id + '.webp';
    const preview = image.decode().then(() => image, () => {
      if (previews.get(position) === preview) previews.delete(position);
      return null;
    });
    previews.set(position, preview);
    return preview;
  }

  async function showBanner() {
    const position = index;
    const id = skillPosterIds[position];
    const name = heroById.get(id).name;
    const url = './assets/hero-skills/' + id + '.png';
    picture.hidden = true;
    picture.replaceChildren();
    loading.hidden = false;
    loading.textContent = 'Загружаем баннер';
    picture.href = url;
    picture.setAttribute('aria-label', 'Открыть баннер «' + name + '» в полном размере');
    status.textContent = name + ' · ' + (position + 1) + ' из ' + skillPosterIds.length;
    download.href = url;
    download.download = 'NEW — Навыки — ' + name + '.png';
    download.setAttribute('aria-label', 'Скачать PNG: ' + name);
    previous.disabled = position === 0;
    next.disabled = position === skillPosterIds.length - 1;

    for (const cachedPosition of previews.keys()) {
      if (Math.abs(cachedPosition - position) > 1) previews.delete(cachedPosition);
    }
    const image = await loadPreview(position, 'auto');
    if (index !== position) return;

    if (image) {
      picture.replaceChildren(image);
      picture.hidden = false;
      loading.hidden = true;
    } else {
      loading.textContent = 'Не удалось загрузить баннер. Его можно скачать в PNG.';
    }
    if (position + 1 < skillPosterIds.length) loadPreview(position + 1, 'low');
    if (position > 0) loadPreview(position - 1, 'low');
  }
  previous.addEventListener('click', () => {
    index -= 1;
    showBanner();
  });
  next.addEventListener('click', () => {
    index += 1;
    showBanner();
  });
  showBanner();
  section.append(heading, hint, card);
  page.append(section);
}

export function mountQuickEventPosters(page, route) {
  const matches = quickEventPosters.filter(poster => poster.route === route);
  if (!matches.length) return;

  const section = create('section', 'guide-posters quick-event-posters');
  if (route === 'alliance-duel') section.classList.add('duel-day-posters');
  const heading = create('h3', '', route === 'alliance-duel' ? 'Дуэль по дням' : 'Короткая шпаргалка');
  heading.id = 'quick-event-heading';
  section.setAttribute('aria-labelledby', heading.id);
  const list = create('ul', 'poster-grid poster-grid-first');
  section.append(heading);

  if (matches.length > 1) {
    const label = create('label', 'quick-event-choice', route === 'alliance-duel' ? 'Выберите день' : 'Выберите шпаргалку');
    const select = create('select', '');
    for (const poster of matches) select.add(new Option(poster.title, poster.id));
    if (route === 'alliance-duel') select.options[0].textContent = 'Вся неделя';
    select.addEventListener('change', () => {
      list.replaceChildren(posterCard(matches[select.selectedIndex]));
    });
    label.append(select);
    section.append(label);
  }
  list.append(posterCard(matches[0]));
  section.append(list);
  page.append(section);
}

export function mountGuidePosters(page, route) {
  const matches = posters.filter(poster => poster.route === route);
  if (!matches.length) return;

  const gallery = create('section', 'guide-posters');
  const heading = create('h3', '', 'Визуальные памятки NEW');
  heading.id = 'guide-posters-heading';
  gallery.setAttribute('aria-labelledby', heading.id);
  gallery.append(heading);
  if (matches.length > 4) {
    const detail = create('details', 'guide-posters-more');
    const featured = matches.find(poster => poster.id === 'tip-hero-classes') ?? matches[0];
    detail.append(create('summary', '', 'Другие памятки (' + (matches.length - 1) + ')'));
    const tiles = create('ul', 'poster-grid');
    tiles.append(...matches.filter(poster => poster !== featured).map(posterCard));
    detail.append(tiles);
    const first = create('ul', 'poster-grid poster-grid-first');
    first.append(posterCard(featured));
    gallery.append(first, detail);
  } else {
    const grid = create('ul', 'poster-grid');
    grid.append(...matches.map(posterCard));
    gallery.append(grid);
  }
  const anchor = page.querySelector(':scope > .expanded-guide') ?? page.querySelector(':scope > .references');
  if (anchor) anchor.before(gallery);
  else page.append(gallery);
}

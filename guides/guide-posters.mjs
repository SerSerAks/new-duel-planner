import { create } from './guide-layout.mjs';
import { diagrams, posters } from './poster-data.mjs?v=posters-1';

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
  const url = './assets/posters/' + poster.id + '.png';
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
  const source = link('Источник', 'https://madmoo.gg' + poster.source);
  source.setAttribute('aria-label', 'Источник памятки «' + poster.title + '»');
  actions.append(download, source);

  const text = create('details', 'poster-transcript');
  text.append(create('summary', '', 'Текст памятки'));
  const lines = create('ul', 'poster-transcript-lines');
  for (const line of poster.lines) lines.append(create('li', '', transcript(line)));
  text.append(lines);
  content.append(heading, actions, text);
  card.append(picture, content);
  return card;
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

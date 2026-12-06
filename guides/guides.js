import { mountGiftCodes } from './gift-codes.mjs';
import { articles, extraSearch, links, sections } from './articles.mjs?v=crystal-valley-v2';
import { additions } from './details.mjs?v=crystal-valley-v2';
import { mountLiveClocks } from './full-planners.mjs?v=hero-planner-table';
import { plannerFor } from './planners.mjs?v=hero-planner-table';
import { mountHome } from './home.mjs?v=home-and-profile';
import { mountChecklist } from './checklist.mjs';
import { mountAllianceDuel } from './alliance-duel.mjs';
import { mountEventsCalendar } from './events-calendar.mjs?v=cheese-trap-schedule';
import { mountNewServer } from './new-server.mjs?v=guides-expanded-1';
import { mountProfile, profileAdvisory } from './profile.mjs';
import { mountTools } from './quick-calculators.mjs';
import { mountExpanded } from './expanded-guides.mjs?v=crystal-valley-v2';
import { mountGuideMaps, mountGuideVisuals } from './guide-visuals.mjs?v=guide-visuals-2';
import { expandedContent } from './expanded-content.mjs?v=crystal-valley-v2';
import { mountGuidePosters, mountHeroSkillPosters, mountQuickEventPosters } from './guide-posters.mjs?v=hero-skills-3';

const get = id => document.getElementById(id);
const results = get('results');
const search = get('search');
const sectionTitles = new Map(sections);
const byId = new Map(articles.map(article => [article.id, article]));
const normal = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е').normalize('NFC');
let selectedSection = '';
let stopPage;

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function anchor(label, href, className) {
  const item = node('a', className, label);
  item.href = href;
  return item;
}

function sectionMenu() {
  return [['', 'Все гайды'], ...sections].map(([id, title]) => {
    const button = node('button', 'section-button', title);
    button.type = 'button';
    button.dataset.section = id;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      selectedSection = id;
      search.value = '';
      if (route() !== 'catalogue') location.hash = '/catalogue';
      else draw();
    });
    return button;
  });
}

function visibleArticles() {
  const terms = normal(search.value).trim().split(/\s+/).filter(Boolean);
  return articles.filter(article => {
    if (selectedSection && selectedSection !== article.section) return false;
    const details = additions.get(article.id).sections.flat().concat(expandedContent.get(article.id)?.flat() ?? []);
    const text = normal([article.title, article.description, ...article.steps, ...details, article.id, extraSearch[article.id] || ''].join(' '));
    return terms.every(term => text.includes(term));
  });
}

function catalogue() {
  const matches = visibleArticles();
  const heading = node('h2', 'view-title', selectedSection ? sectionTitles.get(selectedSection) : 'Все гайды');
  const count = node('p', 'count', 'Найдено ' + matches.length + ' из ' + articles.length);
  count.setAttribute('role', 'status');
  if (!matches.length) return [heading, count, node('p', 'empty', 'По этому запросу ничего не найдено. Попробуйте другое название или выберите «Все гайды».')];

  const groups = sections.flatMap(([id, label]) => {
    const matching = matches.filter(article => article.section === id);
    if (!matching.length) return [];
    const group = node('section', 'group');
    if (!selectedSection) group.append(node('h3', 'group-title', label));
    const list = node('ul', 'listing');
    for (const article of matching) {
      const item = node('li', 'listing-item');
      const link = anchor(article.title, '#/' + article.id, 'entry-link');
      const card = node('div', 'entry-content');
      card.append(link, node('p', '', article.description));
      item.append(card);
      list.append(item);
    }
    group.append(list);
    return [group];
  });
  return [heading, count, ...groups];
}

function renderSteps(article) {
  const ordered = node('ol', 'steps');
  ordered.append(...article.steps.map(step => node('li', '', step)));
  return ordered;
}

function articlePage(article) {
  const page = node('article', 'article');
  const crumb = anchor('Все гайды', '#/', 'crumb');
  crumb.addEventListener('click', () => {
    selectedSection = '';
    search.value = '';
  });
  const title = node('h2', 'article-title', article.title);
  title.tabIndex = -1;
  page.append(crumb, title, node('p', 'summary', article.description));
  if (article.id === 'hero-building') mountHeroSkillPosters(page);
  if (article.id === 'hero-tier-list' || article.id === 'hero-planner') {
    const nav = node('div', 'home-actions');
    nav.append(anchor('Порядок прокачки навыков · 15 героев', '#/hero-building'));
    page.append(nav);
  }
  mountQuickEventPosters(page, article.id);
  mountGuideMaps(page, article.id);
  if (article.id === 'tools') {
    mountTools(page);
    return page;
  }
  if (article.id === 'start-here') {
    page.append(get('welcome-article').content.cloneNode(true));
    const related = additions.get(article.id).related.map(id => [byId.get(id).title, '#/' + id]);
    page.append(node('h3', '', 'Что почитать дальше'), linkList(related));
    return page;
  }
  if (article.id === 'gift-codes') {
    mountGiftCodes(page);
    const related = ['spending-vip', 'first-week', 'daily-checklist'].map(id => [byId.get(id).title, '#/' + id]);
    page.append(node('h3', '', 'Читайте также в NEW'), linkList(related));
    const navigation = node('nav', 'home-actions');
    navigation.setAttribute('aria-label', 'Соседние гайды');
    navigation.append(anchor('← Устройство альянса', '#/alliance-system'), anchor('Траты и VIP →', '#/spending-vip'));
    page.append(navigation);
    return page;
  }
  if (article.id === 'events-calendar') {
    stopPage = mountEventsCalendar(page, byId);
    const related = ['daily-checklist', 'time-zones', 'server-timeline', 'alliance-duel']
      .map(id => [byId.get(id).title, '#/' + id]);
    page.append(node('h3', '', 'Читайте также в NEW'), linkList(related));
    const navigation = node('nav', 'home-actions');
    navigation.setAttribute('aria-label', 'Соседние гайды');
    navigation.append(anchor('← Войска и тренировка', '#/troops'), anchor('Дуэль альянсов →', '#/alliance-duel'));
    page.append(navigation);
    return page;
  }
  if (article.id === 'alliance-duel') {
    stopPage = mountAllianceDuel(page);
    const related = additions.get(article.id).related.map(id => [byId.get(id).title, '#/' + id]);
    page.append(node('h3', '', 'Читайте также в NEW'), linkList(related));
    const navigation = node('nav', 'home-actions');
    navigation.setAttribute('aria-label', 'Соседние гайды');
    navigation.append(anchor('← Обзор событий', '#/events-calendar'), anchor('AvA →', '#/ava'));
    page.append(navigation);
    return page;
  }
  if (article.id === 'new-server') {
    mountNewServer(page);
    const related = ['ava', 'kingdom-war', 'first-week', 'server-timeline'].map(id => [byId.get(id).title, '#/' + id]);
    page.append(node('h3', '', 'Читайте также в NEW'), linkList(related));
    const navigation = node('nav', 'home-actions');
    navigation.setAttribute('aria-label', 'Соседние гайды');
    navigation.append(
      anchor('← ' + byId.get('first-week').title, '#/first-week'),
      anchor(byId.get('daily-checklist').title + ' →', '#/daily-checklist'),
    );
    page.append(navigation);
    return page;
  }
  if (article.id === 'daily-checklist') {
    stopPage = mountChecklist(page);
    const related = ['first-week', 'covert-falcon', 'arena', 'time-zones'].map(id => [byId.get(id).title, '#/' + id]);
    page.append(node('h3', '', 'Читайте также в NEW'), linkList(related));
    const navigation = node('nav', 'home-actions');
    navigation.setAttribute('aria-label', 'Соседние гайды');
    navigation.append(
      anchor('← ' + byId.get('new-server').title, '#/new-server'),
      anchor(byId.get('time-zones').title + ' →', '#/time-zones'),
    );
    page.append(navigation);
    return page;
  }
  if (article.id === 'my-account') mountProfile(page);
  const advisory = profileAdvisory(article.id);
  if (advisory) page.append(advisory);
  page.append(node('h3', '', 'Что делать'), renderSteps(article));
  const extra = additions.get(article.id);
  for (const [heading, text] of extra.sections) {
    page.append(node('h3', '', heading), node('p', 'article-copy', text));
  }
  const planner = plannerFor(article.id);
  if (planner) page.append(planner);
  if (article.id === 'time-zones') stopPage = mountLiveClocks(planner);
  mountExpanded(page, article);

  const resources = links[article.id] || [];
  const onSite = resources.filter(([, href]) => !href.startsWith('https://'));
  if (onSite.length) page.append(node('h3', '', 'Инструменты и материалы NEW'), linkList(onSite));
  const related = extra.related.map(id => [byId.get(id).title, '#/' + id]);
  page.append(node('h3', '', 'Читайте также в NEW'), linkList(related));

  const sources = resources.filter(([, href]) => href.startsWith('https://'));
  if (sources.length) {
    const details = node('details', 'references');
    details.append(node('summary', '', 'Дополнительные источники'), linkList(sources));
    page.append(details);
  }
  return page;
}

function linkList(entries) {
  const list = node('ul', 'links');
  for (const [label, href] of entries) {
    const item = node('li', '');
    item.append(anchor(label, href));
    list.append(item);
  }
  return list;
}

const buttons = sectionMenu();
get('sections').append(...buttons);

function route() {
  return location.hash.replace(/^#\/?/, '');
}

function draw(focusArticle = false) {
  const id = route();
  const article = byId.get(id);
  const showHome = !id && !selectedSection && !search.value.trim();
  const hero = get('home-hero');
  const today = get('home-today-panel');
  const profileLink = document.querySelector('.site-profile');
  stopPage?.();
  stopPage = undefined;
  hero.replaceChildren();
  today.replaceChildren();
  if (id === 'my-account') profileLink.setAttribute('aria-current', 'page');
  else profileLink.removeAttribute('aria-current');
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.section === (article?.section || selectedSection)));
  }
  document.title = article ? article.title + ' · Гайды NEW' : 'Гайды Last Asylum: Plague · NEW';
  if (article) {
    const page = articlePage(article);
    mountGuideVisuals(page, article.id);
    mountGuidePosters(page, article.id);
    results.replaceChildren(page);
    if (focusArticle) results.querySelector('h2').focus({ preventScroll: true });
  } else {
    const pages = catalogue();
    if (id && id !== 'catalogue') pages.unshift(node('p', 'empty', 'Страница не найдена. Выберите гайд ниже.'));
    if (showHome) {
      hero.append(get('home-hero-template').content.cloneNode(true));
      today.append(get('home-today-template').content.cloneNode(true));
      results.replaceChildren(get('home-dashboard-template').content.cloneNode(true));
      stopPage = mountHome(results.closest('main'), articles.length, sections.length);
      results.append(...pages);
    } else results.replaceChildren(...pages);
  }
}

search.addEventListener('input', () => {
  selectedSection = '';
  if (route()) history.replaceState(null, '', location.pathname + location.search);
  draw();
});
window.addEventListener('hashchange', () => {
  draw(true);
  window.scrollTo(0, 0);
});
draw();

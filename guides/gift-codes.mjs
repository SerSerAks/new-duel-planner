import { checkedOn, expiredCodes, giftCodes } from './gift-code-data.mjs';

const labels = {
  both: ['В двух списках', 'LastAsylum.gg и Last Asylum Builder'],
  region: ['Возможны ограничения', 'Оба списка, проверьте регион и сервер'],
  mixed: ['Спорный', 'Списки расходятся по доступности'],
  single: ['Один источник', 'LastAsylum.gg'],
};

const feedUrl = 'https://raw.githubusercontent.com/SerSerAks/new-duel-planner/main/guides/gift-code-feed.json';
const knownCodes = new Set([...giftCodes.map(([code]) => code), ...expiredCodes].map(code => code.toUpperCase()));
let feedRequest;

async function readFeed(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Gift code feed unavailable');
  const { codes } = await response.json();
  if (!Array.isArray(codes) || !codes.length) throw new Error('Invalid gift code feed');

  const seen = new Set(knownCodes);
  return codes.filter(code => {
    if (typeof code !== 'string' || !/^[A-Za-z0-9]{3,32}$/.test(code)) return false;
    const key = code.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function copyButton(code, status) {
  const button = element('button', 'Копировать');
  button.type = 'button';
  button.setAttribute('aria-label', 'Копировать ' + code);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      status.textContent = 'Скопирован ' + code + '.';
    } catch {
      status.textContent = 'Скопируйте вручную: ' + code + '.';
    }
  });
  return button;
}

function appendCode(list, code, status) {
  const item = element('li');
  item.append(element('code', code), copyButton(code, status));
  list.append(item);
}

async function mountNewGiftCodes(root, status) {
  // GitHub Actions commits do not trigger a branch-based Pages deployment.
  feedRequest ??= readFeed(feedUrl)
    .catch(() => readFeed(new URL('./gift-code-feed.json', import.meta.url)))
    .catch(() => []);
  const codes = await feedRequest;
  if (!codes.length) return;

  const panel = root.querySelector('[data-gift-feed]');
  const list = panel.querySelector('ul');
  for (const code of codes) appendCode(list, code, status);
  panel.hidden = false;
}

function showDate(node) {
  node.dateTime = checkedOn;
  node.textContent = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(checkedOn + 'T00:00:00Z'));
}

export function mountHomeGiftCodes(root) {
  const status = root.querySelector('#home-copy-status');
  const list = root.querySelector('#home-codes');
  showDate(root.querySelector('#home-codes-date'));
  for (const [code, label] of giftCodes) {
    if (label !== 'both') continue;
    appendCode(list, code, status);
  }
  void mountNewGiftCodes(root, status);
}

export function mountGiftCodes(page) {
  page.append(document.getElementById('gift-codes-template').content.cloneNode(true));
  const get = id => page.querySelector('#' + id);
  showDate(get('gift-date'));
  const status = get('gift-copy-status');
  for (const [code, label, seen, reward] of giftCodes) {
    const row = document.createElement('tr');
    const header = element('th');
    header.scope = 'row';
    header.className = 'gift-code-cell';
    header.append(element('code', code), copyButton(code, status));
    const [labelText, source] = labels[label];
    const cell = element('td', labelText);
    cell.className = 'gift-status-' + label;
    row.append(header, cell, element('td', reward || '—'), element('td', seen || '—'), element('td', source));
    get(label === 'both' ? 'gift-priority' : 'gift-other').append(row);
  }
  for (const code of expiredCodes) get('gift-archive').append(element('li', code));
  void mountNewGiftCodes(page, status);
}

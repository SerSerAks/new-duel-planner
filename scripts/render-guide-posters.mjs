// Run with Playwright installed and Chromium available:
// PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROME_PATH=/path/to/chrome node scripts/render-guide-posters.mjs
// Add --quick for the event cheat sheets, or --duel for the seven illustrated days.
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { diagrams, posters } from '../guides/poster-data.mjs';
import { quickEventPosters } from '../guides/quick-event-data.mjs';

const duel = quickEventPosters.filter(poster => poster.illustrated);
const selected = process.argv.includes('--duel') ? duel
  : process.argv.includes('--quick') ? quickEventPosters : posters;
const duelArt = selected.some(poster => poster.illustrated)
  ? await readFile(new URL('../guides/assets/duel-art-atlas.png', import.meta.url))
  : null;
const duelAtlasHeight = duelArt && (420 * 4 * duelArt.readUInt32BE(20)) / duelArt.readUInt32BE(16);

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = new URL('../guides/assets/posters/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const icons = {
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 4h0',
  shield: 'M12 3 4 6v5c0 5 3.6 8.7 8 10 4.4-1.3 8-5 8-10V6l-8-3Zm0 4v9',
  box: 'M4 8h16v12H4zM3 8l2-4h14l2 4M10 12h4v4h-4z',
  raven: 'M4 17c3-6 6-7 12-8l4-4-1 7-4 3-3 4H6l1-3Z',
  build: 'M4 20h16M6 20V9h4V5h4v4h4v11M10 15h4v5',
  book: 'M3 5c5-1 7 0 9 2 2-2 4-3 9-2v13c-5-1-7 0-9 2-2-2-4-3-9-2V5Zm9 2v13',
  star: 'm12 3 2.7 5.6 6.3.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.5l6.3-.9L12 3Z',
  sword: 'm6 15 11-11 4-1-1 4L9 18m-5-5 7 7m-5-3-3 3 1 1 3-3',
  cart: 'M4 6h13l3 9H5L4 6ZM7 15v4m9-4v4M17 8h4',
  flag: 'M6 21V4m0 1c4-4 8 3 13-1v10c-5 4-9-3-13 1',
  heal: 'M9 3h6v4l3 4v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7l3-4V3Zm3 8v6m-3-3h6',
  flow: 'M3 6h7v5H3zM14 13h7v5h-7zM10 8h7v5m-3-3 3 3 3-3',
  formation: 'M3 6h5v5H3zM16 6h5v5h-5zM3 15h5v5H3zM10 15h4v5h-4zM16 15h5v5h-5z',
  boots: 'M6 3h7v8l6 3v5H5v-7l1-9zm-1 13h14',
  glove: 'M5 12V8a2 2 0 0 1 3-1V4a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v2a2 2 0 0 1 3 1v6l-4 5H8l-3-8Z',
  armor: 'M4 7l5-4 3 4 3-4 5 4-3 5v7H7v-7L4 7Zm3 10h10',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

function battle([, links, , defeated = [], area]) {
  const ours = [[236, 100], [236, 206], [100, 65], [100, 153], [100, 241]];
  const theirs = [[389, 100], [389, 206], [526, 65], [526, 153], [526, 241]];
  const nodes = (team, type) => team.map(([x, y], i) => {
    const fallen = type === 'enemy' && defeated.includes(i + 1);
    return `<g class="battle-node ${type}${fallen ? ' fallen' : ''}"><circle cx="${x}" cy="${y}" r="22"/><text x="${x}" y="${y + 7}">${fallen ? '×' : i + 1}</text></g>`;
  }).join('');
  const used = new Set();
  const arrows = links.map(([from, to]) => {
    const [x, y] = ours[from - 1];
    const [ex, ey] = theirs[to - 1];
    const pair = from + ':' + to;
    const curve = used.has(pair) ? -27 : 0;
    used.add(pair);
    return `<path class="battle-arrow" d="M ${x + 23} ${y} Q ${(x + ex) / 2} ${(y + ey) / 2 + curve} ${ex - 25} ${ey}" marker-end="url(#arrow)"/>`;
  }).join('');
  const zone = area === 'circle' ? '<circle class="battle-area" cx="526" cy="241" r="105"/>' :
    area === 'strip' ? '<rect class="battle-area" x="237" y="62" width="305" height="76" rx="12"/>' : '';
  return `<div class="battle-label"><span>Наш отряд</span><span>Соперник</span></div><svg class="battle" viewBox="0 0 626 292">
    <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="m0 0 10 5-10 5z" fill="#edc385"/></marker></defs>
    ${zone}${arrows}${nodes(ours, 'friendly')}${nodes(theirs, 'enemy')}</svg>`;
}

function timeline() {
  const active = [4.5, 9.5, 16.8, 22.1, 27.6];
  const ultimate = [15.7, 31];
  const mark = (time, name) => `<span class="${name}" style="--at:${time / 32 * 100}%"></span>`;
  const ticks = [0, 8, 16, 24, 32];
  return `<div class="timeline"><div><b>Активный</b><div class="track">${active.map(t => mark(t, 'active')).join('')}</div></div>
    <div><b>Ульта</b><div class="track">${ultimate.map(t => mark(t, 'ultimate')).join('')}</div></div>
    <div><b>Секунды</b><div class="timeline-ticks">${ticks.map(t => '<span>' + t + '</span>').join('')}</div></div></div>`;
}

function diagram(key) {
  const spec = diagrams[key];
  const [type, labels, caption] = spec;
  let inside;
  if (type === 'battle') inside = battle(spec);
  if (type === 'timeline') inside = timeline();
  if (type === 'flow') inside = `<div class="flow-row">${labels.map(label => '<span>' + esc(label) + '</span>').join('<i>→</i>')}</div>`;
  if (type === 'icons') inside = `<div class="icon-row">${labels.map(([symbol, label], index) => {
    const gear = ['armor', 'boots', 'sword', 'glove'];
    return '<div class="icon-card"><div class="badge">' + icon(key === 'gear' ? gear[index] : symbol) + '</div><b>' + esc(label) + '</b></div>';
  }).join('')}</div>`;
  if (type === 'roles') inside = `<div class="role-line"><div>${icon('shield')}1 · Танк</div><div>${icon('shield')}2 · Танк</div></div>
    <div class="role-line"><div>${icon('sword')}3 · Урон</div><div>${icon('heal')}4 · Поддержка</div><div>${icon('sword')}5 · Урон</div></div>`;
  if (type === 'marker') inside = `<div class="map-design"><div class="marker"><div class="marker-label"><b>${esc(labels[0])}</b>${esc(labels[1])}</div><div class="badge">${icon('flag')}</div><div class="map-city">${icon('build')}</div></div></div>`;
  if (!inside) throw Error('Unknown diagram ' + key);
  return `<div class="diagram">${inside}<div class="legend">${esc(caption)}</div></div>`;
}

function blocks(lines) {
  const groups = [];
  for (const line of lines) {
    const type = line[0];
    const rest = line.slice(1);
    if (type === '=' && groups.at(-1)?.type === '=') groups.at(-1).lines.push(rest);
    else groups.push({ type, lines: [rest] });
  }
  return groups.map(({ type, lines: values }) => {
    const [line] = values;
    if (type === '*') {
      const [mark, title, copy] = line.split('|');
      return `<div class="box"><div class="badge">${icon(mark)}</div><div><b>${esc(title)}</b><p>${esc(copy)}</p></div></div>`;
    }
    if (type === '!') return `<aside>${esc(line)}</aside>`;
    if (type === '>') return diagram(line);
    if (type === '=') return '<table>' + values.map((row, index) => {
      const cell = index ? 'td' : 'th';
      return '<tr>' + row.split('|').map(value => `<${cell}${value === '●' ? ' class="check"' : ''}>${esc(value)}</${cell}>`).join('') + '</tr>';
    }).join('') + '</table>';
    throw Error('Unknown line type ' + type);
  }).join('');
}

const duelColors = ['#b9e1ff', '#ffc473', '#a8e3ee', '#ace8be', '#efd19b', '#ffbcb0', '#f6d899'];
const duelArtFocus = [.04, .56, .45, .03, .36, .35, .4];

function duelLayout(poster) {
  const index = duel.indexOf(poster);
  const [weekday, phase] = poster.title.split(' · ');
  const day = index < 6 ? 'День ' + (index + 1) + ' · ' + weekday : weekday;
  const artX = -420 * (index % 4);
  const tileHeight = duelAtlasHeight / 2;
  const artY = (265 - tileHeight) * duelArtFocus[index] - Math.floor(index / 4) * tileHeight;
  const art = 'data:image/png;base64,' + duelArt.toString('base64');
  const tasks = poster.lines.filter(line => line.startsWith('*'));
  const note = poster.lines.find(line => line.startsWith('!'))?.slice(1);
  return `<main class="duel" style="--accent:${duelColors[index]}">
    <header><div class="duel-art" style="background-image:url(${art});background-position:${artX}px ${artY}px"></div>
      <div class="duel-heading"><span class="brand">NEW</span><span class="duel-series">${esc(poster.subtitle)}</span>
      <p>${esc(day)}</p><h1>${esc(phase)}</h1></div></header>
    <div class="blocks">${blocks(tasks)}</div>
    ${note ? `<aside>${icon('flag')}<span>${esc(note)}</span></aside>` : ''}
  </main>`;
}

const style = `
  *{box-sizing:border-box}html,body{margin:0;background:#141a19;color:#f1eee5}body{font:24px/1.35 "Trebuchet MS",Arial,sans-serif}
  main{width:740px;min-height:480px;position:relative;padding:50px 44px 32px;background:
  linear-gradient(130deg,#172c26 0%,#141d1a 47%,#141a19 100%);border-top:8px solid #edc385;overflow:hidden}
  header{position:relative;margin-bottom:26px;padding-bottom:24px;border-bottom:1px solid #507064}
  .brand{font-weight:900;letter-spacing:.13em;font-size:21px;color:#141a19;background:#edc385;display:inline-block;padding:4px 10px}
  h1{font:700 53px/1.01 Georgia,serif;margin:23px 0 12px;max-width:600px;letter-spacing:-.025em;hyphens:auto;text-wrap:balance}
  header p{margin:0;color:#c6d3cb;font-size:23px}.watermark{position:absolute;right:3px;top:-29px;opacity:.19;color:#dfbd7a}
  .watermark svg{width:125px;height:125px;stroke-width:.8}
  svg{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;display:block}
  .blocks{display:grid;gap:13px}.box{border:1px solid #466056;border-left:4px solid #b99156;border-radius:8px;background:#1d2c27;padding:15px 17px;display:grid;grid-template-columns:42px 1fr;gap:16px}
  b{color:#f4d79e;font-size:24px}.box p{margin:4px 0 0;font-size:22px;color:#f1eee5}
  .badge{width:40px;height:40px;display:grid;place-items:center;background:#263e34;border:1px solid #638478;border-radius:7px;color:#f0cc8a}.badge svg{width:25px;height:25px}
  table{width:100%;border-spacing:0;border:1px solid #466056;border-radius:8px;overflow:hidden;font-size:21px;text-align:left}
  td,th{padding:9px 11px;border-bottom:1px solid #385249;vertical-align:top}
  th{background:#2a4438;color:#f4d79e;font-weight:700}
  td{background:#1d2c27}tr:nth-child(odd) td{background:#21332a}tr:last-child td{border-bottom:0}
  .check{color:#91dfac;font-weight:700}aside{background:#304233;color:#f2e2bf;border-radius:7px;padding:12px 15px;font-size:19px;border-left:3px solid #9f8456}
  .diagram{border:1px solid #4b675a;border-radius:9px;background:#162a24;padding:15px 14px}
  .flow-row,.role-line,.icon-row{display:flex;gap:8px;align-items:center;justify-content:center}.flow-row span,.role-line div,.icon-card{background:#263f33;border:1px solid #5b7d6f;border-radius:6px;padding:10px 8px;text-align:center;flex:1;font-size:20px;color:#f2d6a0}
  .flow-row i{color:#e5bc79;font-style:normal}.role-line + .role-line{margin-top:8px}.role-line svg{display:inline-block;width:23px;height:23px;margin-right:8px;vertical-align:middle}
  .icon-card .badge{margin:auto auto 7px}.icon-card b{font-size:18px}.legend{font-size:18px;color:#c4d5ca;margin:10px 4px 0}
  .battle-label{display:flex;justify-content:space-between;color:#efdcac;font-size:20px;padding-inline:18px}
  .battle{width:100%;height:auto}.battle-node circle{stroke-width:2}.battle-node text{fill:#f1eee5;stroke:none;text-anchor:middle;font:700 22px "Trebuchet MS",sans-serif}
  .friendly circle{fill:#28594b;stroke:#8dc9b6}.enemy circle{fill:#562f2d;stroke:#e09985}.fallen{opacity:.4}
  .battle-arrow{stroke:#edc385;stroke-width:3}.battle-area{fill:#a85847;fill-opacity:.42;stroke:#efb39d;stroke-dasharray:7 5}
  .timeline{display:grid;gap:12px;margin:12px 10px}.timeline > div{display:grid;grid-template-columns:115px 1fr;align-items:center;gap:8px}.timeline b{font-size:18px}
  .track{height:3px;background:#779e8f;position:relative;margin-right:10px}.track span{position:absolute;left:var(--at);top:50%;translate:-50% -50%;border-radius:50%;width:13px;height:13px;background:#a2d9bd}.track .ultimate{height:23px;width:9px;border-radius:2px;background:#edc385}.timeline-ticks{display:flex;justify-content:space-between;font-size:16px;color:#bdd6cb}
  .map-design{height:190px;display:grid;place-items:center;background:repeating-linear-gradient(35deg,#233d32 0 45px,#345245 46px,#233d32 47px 89px);border-radius:6px}
  .marker{display:grid;justify-items:center;gap:5px}.marker-label{display:grid;background:#f2e8cf;color:#211e18;padding:7px 15px;border-radius:5px;text-align:center;font-size:17px}.marker-label b{color:#573326}.marker .badge{background:#682f29;color:#ffb79f}.map-city{padding:5px 18px;background:#274638;border-radius:50%;color:#e7c59d}.map-city svg{width:35px;height:35px}
  footer{border-top:1px solid #496358;margin-top:24px;padding-top:13px;color:#b5c8be;font-size:17px;display:flex;justify-content:space-between;gap:16px}
  main.quick{padding:34px 35px 26px;min-height:0}
  .quick header{margin-bottom:17px;padding-bottom:16px}
  .quick h1{font-size:53px;margin:16px 0 7px}
  .quick .box{padding:12px 16px}
  .quick b,.quick .box p{font-size:27px}
  .quick aside{font-size:23px}
  .quick footer{margin-top:18px}
  main.duel{width:1280px;min-height:0;padding:25px 30px 29px;border:0;
    background:radial-gradient(ellipse at 90% 0%,#304733 0%,transparent 55%),linear-gradient(140deg,#0c1817,#17241b);
    box-shadow:inset 0 0 0 3px #ba9556,inset 0 0 0 8px #10201b,inset 0 0 0 9px #54482d}
  .duel header{isolation:isolate;display:flex;align-items:center;height:265px;overflow:hidden;margin:0 0 15px;
    padding:0 35px;border:1px solid #9d8050;border-radius:3px;
    background:radial-gradient(ellipse at 87% 55%,#33453c,#0c1918 73%)}
  .duel-heading{position:relative;width:100%;z-index:1}
  .duel .brand{font-size:27px;padding:5px 12px}
  .duel-series{margin-left:14px;color:#e6d3a6;font-size:25px;font-weight:bold}
  .duel header p{color:#f1e5cb;font-size:36px;font-weight:bold;line-height:1.15;margin:18px 0 4px}
  .duel h1{color:var(--accent);font-size:92px;letter-spacing:-.045em;text-wrap:initial;margin:0;max-width:780px;line-height:1.06}
  .duel-art{position:absolute;right:0;top:0;width:420px;height:265px;background-size:1680px auto;background-repeat:no-repeat;
    mask-image:linear-gradient(90deg,transparent,#000 27%)}
  .duel-art::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#0b1717a8,transparent 44%)}
  .duel .blocks{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
  .duel .box{min-height:147px;gap:19px;padding:18px 20px;grid-template-columns:70px 1fr;
    border:1px solid #977b4d;border-top:3px solid var(--accent);border-radius:4px;background:linear-gradient(133deg,#26382e,#14231e)}
  .duel .badge{width:69px;height:69px;border-color:#a88a56;color:var(--accent);background:radial-gradient(circle,#3a4e3f,#1b2b26);border-radius:10px}
  .duel .badge svg{width:43px;height:43px}
  .duel b{font-size:33px;line-height:1.12;color:var(--accent)}
  .duel .box p{font-size:29px;line-height:1.22;margin-top:7px;text-wrap:pretty}
  .duel aside{display:flex;align-items:center;gap:14px;margin-top:13px;padding:12px 19px;
    border:1px solid #b69358;border-radius:3px;background:linear-gradient(90deg,#61452e,#382c1c);font-size:26px;font-weight:700}
  .duel aside svg{width:28px;height:28px;flex:none;color:#ffce78}
`;

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1650 }, deviceScaleFactor: 1 });
  for (const poster of selected) {
    const main = poster.illustrated ? duelLayout(poster) : `<main${poster.quick ? ' class="quick"' : ''}>
      <header><span class="brand">NEW</span><div class="watermark">${icon(poster.icon)}</div>
      <h1>${esc(poster.title)}</h1><p>${esc(poster.subtitle)}</p></header>
      <div class="blocks">${blocks(poster.lines)}</div><footer><span>Справочник альянса NEW</span>${poster.quick ? '' : '<span>По материалам Madmoo</span>'}</footer>
      </main>`;
    await page.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8"><style>${style}</style>${main}</html>`);
    const card = page.locator('main');
    const dimensions = await card.evaluate(node => ({ width: node.scrollWidth, height: node.offsetHeight }));
    if (dimensions.width > (poster.illustrated ? 1280 : 740) || dimensions.height > 1650) {
      throw Error(poster.id + ' overflows ' + JSON.stringify(dimensions));
    }
    await card.screenshot({ path: fileURLToPath(new URL(poster.id + '.png', out)), animations: 'disabled' });
  }
  console.log('Rendered ' + selected.length + ' Russian posters');
} finally {
  await browser.close();
}

import { buildSummary } from './profile-data.mjs';
import { openingFromAge, readProfile, saveProfile, serverAge, serverClock } from './profile-store.mjs';

const cards = [
  ['sanctuary-planner', 'Святилище'],
  ['troops', 'Ярус войск'],
  ['hero-planner', 'Уровень героев'],
  ['hero-road', 'Путь героя'],
  ['expedition', 'Экспедиция'],
  ['undead-siege', 'Осада нежити'],
];

export function mountProfile(page) {
  page.append(document.getElementById('profile-template').content.cloneNode(true));
  const form = page.querySelector('#profile-form');
  const inputs = form.elements;
  const result = page.querySelector('#profile-result');
  const status = page.querySelector('#profile-status');
  const saved = readProfile();
  for (const field of form.querySelectorAll('[name]')) {
    if (field.name !== 'age' && Object.hasOwn(saved, field.name)) {
      if (field.type === 'checkbox') field.checked = saved[field.name] === 'on';
      else field.value = saved[field.name];
    }
  }

  const midnight = () => serverClock(new Date(), inputs.offset.value).midnight;
  function updateAge() {
    inputs.age.value = serverAge(inputs.opened.value, midnight()) ?? '';
  }
  inputs.opened.addEventListener('input', updateAge);
  inputs.offset.addEventListener('change', updateAge);
  inputs.age.addEventListener('input', () => {
    if (inputs.age.validity.valid && inputs.age.value) inputs.opened.value = openingFromAge(Number(inputs.age.value), midnight());
  });

  function render(profile) {
    const summary = buildSummary(profile);
    const realm = page.querySelector('#profile-realm');
    const age = serverAge(profile.opened, serverClock(new Date(), profile.offset).midnight);
    realm.textContent = 'Королевство №' + (profile.realm || '—') + (age ? ' · день ' + age : '');
    result.replaceChildren(...cards.map(([id, title]) => {
      const card = document.createElement('div');
      card.className = 'home-card';
      const heading = document.createElement('h4');
      heading.textContent = title;
      const text = document.createElement('p');
      text.textContent = summary[id];
      const link = document.createElement('a');
      link.href = '#/' + id;
      link.textContent = 'Открыть гайд';
      card.append(heading, text, link);
      return card;
    }));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    delete values.age;
    try {
      saveProfile(values);
      status.textContent = 'Профиль сохранён.';
    } catch {
      status.textContent = 'Браузер не разрешил сохранить данные. Расчёт обновлён для этой страницы.';
    }
    render(values);
  });
  updateAge();
  render(saved);
}

export function profileAdvisory(id) {
  if (!cards.some(([route]) => route === id)) return null;
  const info = document.createElement('aside');
  info.className = 'profile-advisory';
  const title = document.createElement('strong');
  title.textContent = 'По вашему профилю';
  const text = document.createElement('p');
  text.textContent = buildSummary(readProfile())[id];
  const link = document.createElement('a');
  link.href = '#/my-account';
  link.textContent = 'Мой профиль';
  info.append(title, text, link);
  return info;
}

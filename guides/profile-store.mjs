const key = 'new-home-profile-v1';
export const kingdom431Opening = '2026-11-10';
export const defaults = { realm: '431', opened: kingdom431Opening, offset: '-2' };
export const offsets = { '-2': 'UTC−2', 0: 'UTC', 2: 'UTC+2', 3: 'UTC+3' };
const dayMs = 86400000;
const hourMs = 3600000;

export function readProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return { ...defaults, ...saved };
  } catch {
    return { ...defaults };
  }
}

export function saveProfile(values) {
  localStorage.setItem(key, JSON.stringify(values));
}

export function serverClock(now, offset) {
  const hours = Object.hasOwn(offsets, offset) ? Number(offset) : Number(defaults.offset);
  const local = new Date(now.getTime() + hours * hourMs);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return { weekday: (local.getUTCDay() + 6) % 7, nextReset: midnight + dayMs - hours * hourMs, local, midnight };
}

export function serverAge(opened, midnight) {
  const time = Date.parse(opened + 'T00:00:00Z');
  return Number.isFinite(time) && time <= midnight ? Math.round((midnight - time) / dayMs) + 1 : null;
}

export function openingFromAge(age, midnight) {
  return new Date(midnight - (age - 1) * dayMs).toISOString().slice(0, 10);
}

export function calendarDate(isoDate, day) {
  const base = new Date(isoDate + 'T00:00:00Z');
  if (!Number.isFinite(base.getTime())) return null;
  base.setUTCDate(base.getUTCDate() + day - 1);
  return base;
}

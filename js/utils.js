export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const pad = (value) => String(value).padStart(2, '0');

export const toISODate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export const plural = (value, forms) => {
  const number = Math.abs(value) % 100;
  const last = number % 10;
  if (number > 10 && number < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
};

export const formatSeats = (seats) => {
  const sorted = [...seats].sort((a, b) => a.row - b.row || a.place - b.place);
  const rows = [...new Set(sorted.map((seat) => seat.row))];
  if (rows.length < 2) return sorted.map((seat) => seat.place).join(', ');
  return rows
    .map((row) => `${row} ряд: ${sorted.filter((seat) => seat.row === row).map((seat) => seat.place).join(', ')}`)
    .join('; ');
};

export const formatDate = (iso) => {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
};

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[char]));

export const readStore = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
};

export const writeStore = (key, value) => sessionStorage.setItem(key, JSON.stringify(value));

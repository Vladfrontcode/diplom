import CinemaApi from './api.js';
import {
  $, addDays, escapeHtml, plural, timeToMinutes, toISODate, weekdays
} from './utils.js';

const api = new CinemaApi();
const days = $('#days');
const movies = $('#movies');
const today = new Date();
today.setHours(0, 0, 0, 0);

let offset = 0;
let selected = today;
let data = null;

const arrow = [
  '<svg viewBox="0 0 7 11" aria-hidden="true">',
  '<path d="M1 1l5 4.5L1 10" fill="none" stroke="#111" stroke-width="1.6"/>',
  '</svg>'
].join('');

const windowDates = () => {
  const count = offset === 0 ? 6 : 5;
  return Array.from({ length: count }, (_, index) => addDays(today, offset + index));
};

const renderDays = () => {
  const current = toISODate(selected);
  const previous = offset > 0
    ? `<button class="days__arrow days__arrow--prev" type="button"
        aria-label="Предыдущие дни" data-prev>${arrow}</button>`
    : '';
  const items = windowDates().map((date) => {
    const iso = toISODate(date);
    const weekday = weekdays[date.getDay()];
    const weekend = date.getDay() === 0 || date.getDay() === 6 ? ' days__item--weekend' : '';
    const active = iso === current ? ' days__item--active' : '';
    const todayLabel = iso === toISODate(today) ? 'Сегодня' : `${weekday},`;
    const dateLabel = iso === toISODate(today) ? `${weekday}, ${date.getDate()}` : date.getDate();
    return `<button class="days__item${active}${weekend}" type="button"
      data-date="${iso}"${iso === current ? ' aria-current="date"' : ''}>
      <span class="days__label">${todayLabel}</span>
      <span class="days__date">${dateLabel}</span>
    </button>`;
  }).join('');

  days.innerHTML = previous + items + `<button class="days__arrow" type="button"
    aria-label="Следующие дни" data-next>${arrow}</button>`;
};

const renderMovies = () => {
  if (!data) return;

  const iso = toISODate(selected);
  const todayISO = toISODate(today);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const openHalls = data.halls.filter((hall) => hall.hall_open === 1);

  const cards = data.films.map((film) => {
    const halls = openHalls.map((hall) => {
      const seances = data.seances
        .filter((seance) => seance.seance_filmid === film.id && seance.seance_hallid === hall.id)
        .sort((a, b) => timeToMinutes(a.seance_time) - timeToMinutes(b.seance_time));

      if (!seances.length) return '';

      const times = seances.map((seance) => {
        const disabled = iso === todayISO && timeToMinutes(seance.seance_time) <= nowMinutes;
        return disabled
          ? `<span class="time time--disabled" aria-disabled="true">${seance.seance_time}</span>`
          : `<a class="time" href="hall.html?seanceId=${seance.id}&date=${iso}">${seance.seance_time}</a>`;
      }).join('');

      return `<div class="hall">
        <h3 class="hall__title">${escapeHtml(hall.hall_name)}</h3>
        <div class="hall__times">${times}</div>
      </div>`;
    }).join('');

    if (!halls) return '';

    const duration = `${film.film_duration} ${plural(film.film_duration, ['минута', 'минуты', 'минут'])}`;
    const description = film.film_description
      ? `<p class="movie__description">${escapeHtml(film.film_description)}</p>`
      : '';

    return `<section class="movie">
      <div class="movie__info">
        <img class="movie__poster" src="${escapeHtml(film.film_poster)}" alt="${escapeHtml(film.film_name)}">
        <div class="movie__content">
          <h2 class="movie__title">${escapeHtml(film.film_name)}</h2>
          ${description}
          <p class="movie__meta">${duration} ${escapeHtml(film.film_origin)}</p>
        </div>
      </div>
      <div class="movie__halls">${halls}</div>
    </section>`;
  }).join('');

  movies.innerHTML = cards;
};

days.addEventListener('click', (event) => {
  const dateButton = event.target.closest('[data-date]');
  if (dateButton) {
    selected = new Date(`${dateButton.dataset.date}T00:00:00`);
    renderDays();
    renderMovies();
    return;
  }

  if (event.target.closest('[data-next]')) {
    offset += 5;
    selected = addDays(today, offset);
    renderDays();
    renderMovies();
    return;
  }

  if (event.target.closest('[data-prev]')) {
    offset = Math.max(0, offset - 5);
    selected = addDays(today, offset);
    renderDays();
    renderMovies();
  }
});

try {
  const response = await api.getData();
  if (!response.success) throw new Error(response.error);
  data = response.result;
  renderDays();
  renderMovies();
} catch (error) {
  alert(error.message || 'Не удалось загрузить расписание');
}

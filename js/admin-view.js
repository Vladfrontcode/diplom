import { escapeHtml, plural, timeToMinutes } from './utils.js';

const COLORS = ['#caff85', '#85ff89', '#85ffd3', '#85e2ff', '#8599ff'];

export const trashMarkup = [
  '<svg viewBox="0 0 16 16" aria-hidden="true">',
  '<path d="M3 4h10M6 4V2.8c0-.4.3-.8.8-.8h2.4c.5 0 .8.4.8.8V4' +
    'M4 4l.7 9.2c0 .4.4.8.8.8h5c.4 0 .8-.4.8-.8L12 4" fill="none" stroke="#555" stroke-width="1.2"/>',
  '<path d="M6.5 7v4M9.5 7v4" fill="none" stroke="#555" stroke-width="1.2"/>',
  '</svg>'
].join('');

export const seatName = (type) => ({
  standart: 'обычное',
  vip: 'VIP',
  disabled: 'заблокировано'
}[type]);

export const filmColor = (films, film) => COLORS[films.indexOf(film) % COLORS.length];

export const hallsMarkup = (halls) => halls.map((hall) => {
  const name = escapeHtml(hall.hall_name);
  return `<li class="hall-list__item">
    <span class="hall-list__name">${name}</span>
    <button class="hall-list__remove" type="button" data-remove-hall="${hall.id}"
      aria-label="Удалить зал «${name}»">${trashMarkup}</button>
  </li>`;
}).join('');

export const choicesMarkup = (halls, activeId) => halls.map((hall) => {
  const active = hall.id === activeId ? ' hall-choice__item--active' : '';
  return `<button class="hall-choice__item${active}" type="button"
    data-hall-id="${hall.id}">${escapeHtml(hall.hall_name)}</button>`;
}).join('');

export const configMarkup = (config) => config.map((row, rowIndex) => {
  const seats = row.map((type, placeIndex) => {
    const label = `Ряд ${rowIndex + 1}, место ${placeIndex + 1}: ${seatName(type)}`;
    return `<button class="admin-seat admin-seat--${type}" type="button"
      data-row="${rowIndex}" data-place="${placeIndex}"
      aria-label="${label}"></button>`;
  }).join('');
  return `<div class="config-row">${seats}</div>`;
}).join('');

export const filmsMarkup = (films) => films.map((film) => {
  const name = escapeHtml(film.film_name);
  const duration = `${film.film_duration} ${plural(film.film_duration, ['минута', 'минуты', 'минут'])}`;
  return `<div class="film-card" data-film-id="${film.id}"
    style="--film-color:${filmColor(films, film)}">
    <img class="film-card__poster" src="${escapeHtml(film.film_poster)}" alt="">
    <div class="film-card__info">
      <p class="film-card__title">${name}</p>
      <p class="film-card__duration">${duration}</p>
    </div>
    <button class="film-card__remove" type="button"
      data-remove-film="${film.id}"
      aria-label="Удалить фильм «${name}»">${trashMarkup}</button>
  </div>`;
}).join('');

export const timelinesMarkup = (halls, seances, films) => {
  const filmById = new Map(films.map((film) => [film.id, film]));

  return halls.map((hall) => {
    const list = seances
      .filter((seance) => seance.seance_hallid === hall.id)
      .sort((a, b) => timeToMinutes(a.seance_time) - timeToMinutes(b.seance_time));

    const chips = list.map((seance) => {
      const film = filmById.get(seance.seance_filmid);
      if (!film) return '';
      const left = (timeToMinutes(seance.seance_time) / 1440) * 100;
      const width = (film.film_duration / 1440) * 100;
      const color = filmColor(films, film);
      return `<div class="timeline__chip" data-seance-id="${seance.id}"
        data-film-id="${film.id}"
        style="left:${left}%;width:${width}%;--film-color:${color}"><span>${escapeHtml(film.film_name)}</span></div>`;
    }).join('');

    const labels = list.map((seance) => {
      const left = (timeToMinutes(seance.seance_time) / 1440) * 100;
      return `<span class="timeline__label" style="left:${left}%">${seance.seance_time}</span>`;
    }).join('');

    return `<div class="timeline" data-hall-id="${hall.id}">
      <h3 class="timeline__title">${escapeHtml(hall.hall_name)}</h3>
      <div class="timeline__box">${chips}</div>
      <div class="timeline__labels">${labels}</div>
    </div>`;
  }).join('');
};

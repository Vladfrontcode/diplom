import { $$, escapeHtml } from './utils.js';
import { filmColor, trashMarkup } from './admin-view.js';

const dragTrash = document.createElement('div');
dragTrash.className = 'drag-trash';
dragTrash.setAttribute('aria-hidden', 'true');
dragTrash.innerHTML = trashMarkup;
document.body.append(dragTrash);

let dragState = null;

const clearHighlight = () => {
  $$('.timeline__box--over').forEach((box) => box.classList.remove('timeline__box--over'));
};

const showDragTrash = (target, type) => {
  const anchor = type === 'film'
    ? target.closest('.admin-section')
    : target.closest('.timeline');
  if (!anchor) return;

  dragTrash.classList.add('drag-trash--visible');

  const itemBox = target.getBoundingClientRect();
  const anchorBox = anchor.getBoundingClientRect();
  const size = dragTrash.offsetWidth;
  const left = Math.max(8, anchorBox.left - size - 16);
  const top = itemBox.top + (itemBox.height - size) / 2;

  dragTrash.style.left = `${left}px`;
  dragTrash.style.top =
    `${Math.max(8, Math.min(top, window.innerHeight - size - 8))}px`;
};

const endDrag = () => {
  if (dragState && dragState.ghost) dragState.ghost.remove();
  if (dragState && dragState.target) {
    dragState.target.classList.remove('film-card--dragging', 'timeline__chip--dragging');
  }
  dragTrash.classList.remove('drag-trash--visible', 'drag-trash--over');
  clearHighlight();
  dragState = null;
};

const startDrag = (event, data) => {
  const startX = event.clientX;
  const startY = event.clientY;
  dragState = { ...data, startX, startY, started: false, ghost: null };

  const move = (moveEvent) => {
    if (!dragState) return;
    const distance = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);

    if (!dragState.started && distance < 6) return;

    if (!dragState.started) {
      dragState.started = true;
      const ghost = document.createElement('div');
      ghost.className = data.type === 'film'
        ? 'drag-ghost'
        : 'drag-ghost drag-ghost--chip';
      ghost.style.setProperty('--film-color', data.color);
      ghost.innerHTML = data.type === 'film'
        ? `<img src="${escapeHtml(data.poster)}" alt=""><span>${escapeHtml(data.name)}</span>`
        : `<span>${escapeHtml(data.name)}</span>`;
      document.body.append(ghost);
      dragState.ghost = ghost;
      data.target.classList.add(data.type === 'film'
        ? 'film-card--dragging'
        : 'timeline__chip--dragging');
      showDragTrash(data.target, data.type);
    }

    moveEvent.preventDefault();
    dragState.ghost.style.left = `${moveEvent.clientX}px`;
    dragState.ghost.style.top = `${moveEvent.clientY - 20}px`;

    const element = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
    const overTrash = Boolean(element && dragTrash.contains(element));
    dragTrash.classList.toggle('drag-trash--over', overTrash);

    if (data.type === 'film') {
      clearHighlight();
      const box = element && element.closest('.timeline__box');
      if (box) box.classList.add('timeline__box--over');
    }
  };

  const up = (upEvent) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    if (!dragState) return;

    const started = dragState.started;
    const element = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
    const overTrash = Boolean(element && dragTrash.contains(element));
    endDrag();

    if (!started) return;

    if (data.type === 'film') {
      if (overTrash) {
        const film = data.getFilm(data.filmId);
        if (film) data.removeFilm(film);
        return;
      }

      const timeline = element && element.closest('.timeline');
      if (timeline) data.openSeance(Number(timeline.dataset.hallId), data.filmId);
      return;
    }

    if (overTrash) {
      data.removeSeance(data.seanceId, data.name);
      return;
    }

    const ownTimeline = data.target.closest('.timeline');
    const targetTimeline = element && element.closest('.timeline');
    if (targetTimeline === ownTimeline) return;

    data.removeSeance(data.seanceId, data.name);
  };

  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
};

export default ({ filmsGrid, timelines, getFilm, getSeance, getFilms,
  removeFilm, removeSeance, openSeance }) => {
  filmsGrid.addEventListener('pointerdown', (event) => {
    const card = event.target.closest('.film-card');
    if (!card || event.target.closest('.film-card__remove')) return;
    const film = getFilm(Number(card.dataset.filmId));
    if (!film) return;
    event.preventDefault();
    startDrag(event, {
      type: 'film',
      target: card,
      filmId: film.id,
      name: film.film_name,
      poster: film.film_poster,
      color: filmColor(getFilms(), film),
      getFilm,
      removeFilm,
      openSeance
    });
  });

  timelines.addEventListener('pointerdown', (event) => {
    const chip = event.target.closest('.timeline__chip');
    if (!chip) return;
    const seance = getSeance(Number(chip.dataset.seanceId));
    const film = seance && getFilm(seance.seance_filmid);
    if (!seance || !film) return;
    event.preventDefault();
    startDrag(event, {
      type: 'seance',
      target: chip,
      seanceId: seance.id,
      name: film.film_name,
      color: filmColor(getFilms(), film),
      removeSeance
    });
  });
};

import CinemaApi from './api.js';
import {
  $, $$, escapeHtml, timeToMinutes
} from './utils.js';
import {
  choicesMarkup, configMarkup, filmsMarkup, hallsMarkup,
  seatName, timelinesMarkup
} from './admin-view.js';
import initAdminDrag from './admin-drag.js';

const api = new CinemaApi();

const state = {
  data: { halls: [], films: [], seances: [] },
  configHallId: null,
  priceHallId: null,
  salesHallId: null,
  config: [],
  seances: []
};

let tempId = -1;

const hallsList = $('#halls-list');
const configHalls = $('#config-halls');
const priceHalls = $('#price-halls');
const salesHalls = $('#sales-halls');
const rowsInput = $('#config-rows');
const placesInput = $('#config-places');
const configGrid = $('#config-grid');
const priceStandart = $('#price-standart');
const priceVip = $('#price-vip');
const filmsGrid = $('#films-grid');
const timelines = $('#timelines');
const salesStatus = $('#sales-status');
const salesButton = $('#sales-button');

const filmDialog = $('#modal-film');
const hallDialog = $('#modal-hall');
const seanceDialog = $('#modal-seance');
const filmForm = $('#form-film');
const hallForm = $('#form-hall');
const seanceForm = $('#form-seance');
const posterButton = $('#poster-button');
const posterInput = $('#film-poster');

const call = async (request) => {
  const response = await request;
  if (!response.success) throw new Error(response.error || 'Ошибка запроса');
  return response.result;
};

const runBusy = async (button, task) => {
  button.disabled = true;
  try {
    await task();
  } finally {
    button.disabled = false;
  }
};

const getHall = (id) => state.data.halls.find((hall) => hall.id === id) || null;

const filmById = (id) => state.data.films.find((film) => film.id === id);

const applyData = (data) => {
  state.data = {
    halls: data.halls || [],
    films: data.films || [],
    seances: data.seances || []
  };

  const halls = state.data.halls;
  const valid = (id) => halls.some((hall) => hall.id === id);
  const first = halls.length ? halls[0].id : null;
  state.configHallId = valid(state.configHallId) ? state.configHallId : first;
  state.priceHallId = valid(state.priceHallId) ? state.priceHallId : first;
  state.salesHallId = valid(state.salesHallId) ? state.salesHallId : first;
  state.seances = state.data.seances.map((seance) => ({ ...seance }));
};

const load = async () => {
  try {
    applyData(await call(api.getData()));
    render();
  } catch (error) {
    alert(error.message || 'Не удалось загрузить данные');
  }
};

const renderHallsList = () => {
  hallsList.innerHTML = hallsMarkup(state.data.halls);
};

const renderChoices = () => {
  configHalls.innerHTML = choicesMarkup(state.data.halls, state.configHallId);
  priceHalls.innerHTML = choicesMarkup(state.data.halls, state.priceHallId);
  salesHalls.innerHTML = choicesMarkup(state.data.halls, state.salesHallId);
};

const renderConfigGrid = () => {
  configGrid.innerHTML = configMarkup(state.config);
};

const readConfig = (hall) => {
  const config = Array.isArray(hall.hall_config) ? hall.hall_config : [];
  return config.map((row) => row.map((type) => (type === 'vip' || type === 'disabled' ? type : 'standart')));
};

const renderConfig = () => {
  const hall = getHall(state.configHallId);
  if (!hall) {
    rowsInput.value = '';
    placesInput.value = '';
    state.config = [];
    renderConfigGrid();
    return;
  }

  rowsInput.value = hall.hall_rows;
  placesInput.value = hall.hall_places;
  state.config = readConfig(hall);
  renderConfigGrid();
};

const renderPrices = () => {
  const hall = getHall(state.priceHallId);
  priceStandart.value = hall ? hall.hall_price_standart : '';
  priceVip.value = hall ? hall.hall_price_vip : '';
};

const renderFilms = () => {
  filmsGrid.innerHTML = filmsMarkup(state.data.films);
};

const renderTimelines = () => {
  timelines.innerHTML = timelinesMarkup(state.data.halls, state.seances, state.data.films);
};

const renderSales = () => {
  const hall = getHall(state.salesHallId);
  if (!hall) {
    salesStatus.textContent = '';
    salesButton.textContent = 'Открыть продажу билетов';
    salesButton.disabled = true;
    return;
  }

  salesButton.disabled = false;
  salesStatus.textContent = hall.hall_open ? '' : 'Всё готово к открытию';
  salesButton.textContent = hall.hall_open
    ? 'Приостановить продажу билетов'
    : 'Открыть продажу билетов';
};

const render = () => {
  renderHallsList();
  renderChoices();
  renderConfig();
  renderPrices();
  renderFilms();
  renderTimelines();
  renderSales();
};

const selectConfigHall = (id) => {
  state.configHallId = id;
  renderChoices();
  renderConfig();
};

const selectPriceHall = (id) => {
  state.priceHallId = id;
  renderChoices();
  renderPrices();
};

const selectSalesHall = (id) => {
  state.salesHallId = id;
  renderChoices();
  renderSales();
};

const buildConfigSize = () => {
  const rows = Math.max(1, Math.floor(Number(rowsInput.value) || 1));
  const places = Math.max(1, Math.floor(Number(placesInput.value) || 1));
  rowsInput.value = rows;
  placesInput.value = places;
  state.config = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: places }, (_, place) =>
      state.config[row] && state.config[row][place]
        ? state.config[row][place]
        : 'standart'
    )
  );
  renderConfigGrid();
};

const openFilmDialog = () => {
  filmForm.reset();
  posterButton.textContent = 'Загрузить постер';
  filmDialog.showModal();
};

const deleteFilm = async (film) => {
  if (!confirm(`Удалить фильм «${film.film_name}»?`)) return;

  try {
    await call(api.removeFilm(film.id));
    await load();
  } catch (error) {
    alert(error.message || 'Не удалось удалить фильм');
  }
};

const deleteSeance = (id, name) => {
  if (!confirm(`Удалить сеанс «${name}»?`)) return;

  state.seances = state.seances.filter((seance) => seance.id !== id);
  renderTimelines();
};

const openSeanceDialog = (hallId, filmId) => {
  const hallOptions = state.data.halls.map((hall) =>
    `<option value="${hall.id}">${escapeHtml(hall.hall_name)}</option>`
  ).join('');
  const filmOptions = state.data.films.map((film) =>
    `<option value="${film.id}">${escapeHtml(film.film_name)}</option>`
  ).join('');

  $('#seance-hall').innerHTML = hallOptions;
  $('#seance-film').innerHTML = filmOptions;
  $('#seance-hall').value = hallId;
  $('#seance-film').value = filmId;
  $('#seance-time').value = '00:00';
  seanceDialog.showModal();
};

const addLocalSeance = (hallId, filmId, time) => {
  const film = filmById(filmId);
  if (!film) return;

  const start = timeToMinutes(time);
  const end = start + film.film_duration;

  if (end > 1439) {
    alert('Сеанс должен заканчиваться не позднее 23:59');
    return;
  }

  const conflict = state.seances.some((seance) => {
    if (seance.seance_hallid !== hallId) return false;
    const other = filmById(seance.seance_filmid);
    if (!other) return false;
    const otherStart = timeToMinutes(seance.seance_time);
    return start < otherStart + other.film_duration && end > otherStart;
  });

  if (conflict) {
    alert('Сеанс пересекается по времени с другими сеансами');
    return;
  }

  state.seances.push({
    id: tempId--,
    seance_hallid: hallId,
    seance_filmid: filmId,
    seance_time: time
  });
  seanceDialog.close();
  renderTimelines();
};

const saveSeances = async () => {
  const added = state.seances.filter((seance) => seance.id < 0);
  const removed = state.data.seances.filter((seance) => !state.seances.some((item) => item.id === seance.id));

  if (!added.length && !removed.length) {
    renderTimelines();
    return;
  }

  try {
    for (const seance of added) {
      await call(api.addSeance(seance.seance_hallid, seance.seance_filmid, seance.seance_time));
    }
    for (const seance of removed) {
      await call(api.removeSeance(seance.id));
    }
  } catch (error) {
    alert(error.message || 'Не удалось сохранить расписание');
  }

  await load();
};

const init = () => {
  $$('.admin-section__toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const content = document.getElementById(button.getAttribute('aria-controls'));
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      content.hidden = expanded;
    });
  });

  configHalls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-hall-id]');
    if (button) selectConfigHall(Number(button.dataset.hallId));
  });

  priceHalls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-hall-id]');
    if (button) selectPriceHall(Number(button.dataset.hallId));
  });

  salesHalls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-hall-id]');
    if (button) selectSalesHall(Number(button.dataset.hallId));
  });

  rowsInput.addEventListener('change', buildConfigSize);
  placesInput.addEventListener('change', buildConfigSize);

  configGrid.addEventListener('click', (event) => {
    const seat = event.target.closest('.admin-seat');
    if (!seat) return;
    const row = Number(seat.dataset.row);
    const place = Number(seat.dataset.place);
    const current = state.config[row][place];
    const next = current === 'standart' ? 'vip' : current === 'vip' ? 'disabled' : 'standart';
    state.config[row][place] = next;
    seat.className = `admin-seat admin-seat--${next}`;
    seat.setAttribute('aria-label', `Ряд ${row + 1}, место ${place + 1}: ${seatName(next)}`);
  });

  $('#config-cancel').addEventListener('click', renderConfig);
  $('#price-cancel').addEventListener('click', renderPrices);
  $('#seances-cancel').addEventListener('click', () => {
    state.seances = state.data.seances.map((seance) => ({ ...seance }));
    renderTimelines();
  });

  $('#config-save').addEventListener('click', (event) => {
    runBusy(event.currentTarget, async () => {
      const hall = getHall(state.configHallId);
      const rows = Math.floor(Number(rowsInput.value));
      const places = Math.floor(Number(placesInput.value));

      if (!hall) {
        alert('Сначала создайте зал');
        return;
      }
      if (!(rows > 0) || !(places > 0)) {
        alert('Количество рядов и мест должно быть больше 0');
        return;
      }

      try {
        await call(api.saveHallConfig(hall.id, rows, places, state.config));
        await load();
      } catch (error) {
        alert(error.message || 'Не удалось сохранить схему зала');
      }
    });
  });

  $('#price-save').addEventListener('click', (event) => {
    runBusy(event.currentTarget, async () => {
      const hall = getHall(state.priceHallId);
      const standart = Number(priceStandart.value);
      const vip = Number(priceVip.value);

      if (!hall) {
        alert('Сначала создайте зал');
        return;
      }
      if (!Number.isFinite(standart) || !Number.isFinite(vip) || standart < 0 || vip < 0) {
        alert('Цены не могут быть отрицательными');
        return;
      }

      try {
        await call(api.savePrices(hall.id, standart, vip));
        await load();
      } catch (error) {
        alert(error.message || 'Не удалось сохранить цены');
      }
    });
  });

  $('#sales-button').addEventListener('click', (event) => {
    runBusy(event.currentTarget, async () => {
      const hall = getHall(state.salesHallId);
      if (!hall) return;

      try {
        await call(api.setHallOpen(hall.id, hall.hall_open ? 0 : 1));
        await load();
      } catch (error) {
        alert(error.message || 'Не удалось изменить продажи');
      }
    });
  });

  hallsList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-hall]');
    if (!button) return;
    const hall = getHall(Number(button.dataset.removeHall));
    if (!hall || !confirm(`Удалить зал «${hall.hall_name}»?`)) return;

    runBusy(button, async () => {
      try {
        await call(api.removeHall(hall.id));
        await load();
      } catch (error) {
        alert(error.message || 'Не удалось удалить зал');
      }
    });
  });

  filmsGrid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-film]');
    if (!button) return;
    const film = filmById(Number(button.dataset.removeFilm));
    if (film) runBusy(button, () => deleteFilm(film));
  });

  $('#add-hall').addEventListener('click', () => {
    hallForm.reset();
    hallDialog.showModal();
  });

  $('#add-film').addEventListener('click', openFilmDialog);

  posterButton.addEventListener('click', () => posterInput.click());
  posterInput.addEventListener('change', () => {
    const [file] = posterInput.files;
    posterButton.textContent = file ? file.name : 'Загрузить постер';
  });

  [filmDialog, hallDialog, seanceDialog].forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target.closest('[data-close]')) dialog.close();
    });
  });

  hallDialog.addEventListener('close', () => hallForm.reset());
  seanceDialog.addEventListener('close', () => seanceForm.reset());
  filmDialog.addEventListener('close', () => {
    filmForm.reset();
    posterButton.textContent = 'Загрузить постер';
  });

  hallForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const button = hallForm.querySelector('button[type="submit"]');

    runBusy(button, async () => {
      const name = hallForm.elements.hallName.value.trim();
      if (!name) {
        alert('Введите название зала');
        return;
      }

      try {
        await call(api.addHall(name));
        hallDialog.close();
        await load();
      } catch (error) {
        alert(error.message || 'Не удалось создать зал');
      }
    });
  });

  filmForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const button = filmForm.querySelector('button[type="submit"]');

    runBusy(button, async () => {
      const data = filmForm.elements;
      const name = data.filmName.value.trim();
      const duration = Number(data.filmDuration.value);
      const description = data.filmDescription.value.trim();
      const origin = data.filmOrigin.value.trim();
      const [file] = data.filePoster.files;

      if (!name || !description || !origin || !(duration > 0)) {
        alert('Заполните все поля фильма');
        return;
      }
      if (!file) {
        alert('Загрузите постер');
        return;
      }
      if (file.type !== 'image/png') {
        alert('Постер должен быть в формате PNG');
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        alert('Размер файла не должен превышать 3 МБ');
        return;
      }

      const formData = new FormData();
      formData.set('filmName', name);
      formData.set('filmDuration', duration);
      formData.set('filmDescription', description);
      formData.set('filmOrigin', origin);
      formData.set('filePoster', file);

      try {
        await call(api.addFilm(formData));
        filmDialog.close();
        await load();
      } catch (error) {
        alert(error.message || 'Не удалось добавить фильм');
      }
    });
  });

  seanceForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const hallId = Number($('#seance-hall').value);
    const filmId = Number($('#seance-film').value);
    const time = $('#seance-time').value;

    if (!hallId || !filmId || !/^\d{2}:\d{2}$/.test(time)) {
      alert('Заполните параметры сеанса');
      return;
    }

    addLocalSeance(hallId, filmId, time);
  });

  $('#seances-save').addEventListener('click', (event) => {
    runBusy(event.currentTarget, saveSeances);
  });

  initAdminDrag({
    filmsGrid,
    timelines,
    getFilm: filmById,
    getSeance: (id) => state.seances.find((item) => item.id === id),
    getFilms: () => state.data.films,
    removeFilm: deleteFilm,
    removeSeance: deleteSeance,
    openSeance: openSeanceDialog
  });

  load();
};

if (sessionStorage.getItem('admin')) {
  init();
} else {
  location.replace('login.html');
}

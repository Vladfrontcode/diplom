import CinemaApi from './api.js';
import { $, writeStore } from './utils.js';

const api = new CinemaApi();
const params = new URLSearchParams(location.search);
const seanceId = Number(params.get('seanceId'));
const date = params.get('date') || '';
const map = $('#hall-map');

const renderSeats = (config, hall) => {
  const container = $('#hall-seats');
  const rows = config.map((row, rowIndex) => {
    const cells = row.map((type, placeIndex) => {
      const rowNumber = rowIndex + 1;
      const placeNumber = placeIndex + 1;

      if (type === 'disabled') {
        return '<span class="seat seat--disabled" aria-hidden="true"></span>';
      }

      if (type === 'taken') {
        return `<span class="seat seat--taken" role="img"
          aria-label="Ряд ${rowNumber}, место ${placeNumber}: занято"></span>`;
      }

      const coast = type === 'vip' ? hall.hall_price_vip : hall.hall_price_standart;
      const vip = type === 'vip' ? ', VIP' : '';
      const label = `Ряд ${rowNumber}, место ${placeNumber}${vip}`;
      return `<button class="seat seat--${type}" type="button"
        data-row="${rowNumber}" data-place="${placeNumber}" data-coast="${coast}"
        aria-pressed="false" aria-label="${label}"></button>`;
    }).join('');
    return `<div class="hall__row">${cells}</div>`;
  }).join('');

  container.innerHTML = rows;
};

const load = async () => {
  if (!seanceId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    location.replace('index.html');
    return;
  }

  try {
    const [dataResponse, configResponse] = await Promise.all([
      api.getData(),
      api.getHallConfig(seanceId, date)
    ]);

    if (!dataResponse.success) throw new Error(dataResponse.error);
    if (!configResponse.success) throw new Error(configResponse.error);

    const seance = dataResponse.result.seances.find((item) => item.id === seanceId);
    const hall = seance && dataResponse.result.halls.find((item) => item.id === seance.seance_hallid);
    const film = seance && dataResponse.result.films.find((item) => item.id === seance.seance_filmid);

    if (!seance || !hall || !film || hall.hall_open !== 1) {
      location.replace('index.html');
      return;
    }

    $('#hall-film').textContent = film.film_name;
    $('#hall-time').textContent = seance.seance_time;
    $('#hall-name').textContent = hall.hall_name;
    $('#legend-standart').textContent = hall.hall_price_standart;
    $('#legend-vip').textContent = hall.hall_price_vip;

    const config = Array.isArray(configResponse.result) ? configResponse.result : [];
    renderSeats(config, hall);

    const selected = new Map();

    $('#hall-seats').addEventListener('click', (event) => {
      const seat = event.target.closest('button.seat');
      if (!seat) return;

      const key = `${seat.dataset.row}-${seat.dataset.place}`;
      if (selected.has(key)) {
        selected.delete(key);
        seat.classList.remove('seat--selected');
        seat.setAttribute('aria-pressed', 'false');
        return;
      }

      selected.set(key, {
        row: Number(seat.dataset.row),
        place: Number(seat.dataset.place),
        coast: Number(seat.dataset.coast)
      });
      seat.classList.add('seat--selected');
      seat.setAttribute('aria-pressed', 'true');
    });

    $('#hall-book').addEventListener('click', () => {
      if (!selected.size) {
        alert('Выберите места');
        return;
      }

      const seats = [...selected.values()];
      writeStore('booking', {
        seanceId,
        date,
        filmName: film.film_name,
        hallName: hall.hall_name,
        time: seance.seance_time,
        seats,
        total: seats.reduce((sum, seat) => sum + seat.coast, 0)
      });
      location.href = 'payment.html';
    });

    map.addEventListener('dblclick', () => {
      if (window.matchMedia('(max-width: 1023px)').matches) {
        map.classList.toggle('hall__map--zoomed');
      }
    });
  } catch (error) {
    alert(error.message || 'Не удалось загрузить схему зала');
    location.replace('index.html');
  }
};

load();

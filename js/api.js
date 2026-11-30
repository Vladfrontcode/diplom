const API_URL = 'https://shfe-diplom.neto-server.ru/';
const REQUEST_TIMEOUT = 10000;

export default class CinemaApi {
  constructor(base = API_URL) {
    this.base = base;
  }

  async request(path, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
      const response = await fetch(this.base + path, {
        ...options,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error('Сервер временно недоступен. Попробуйте позже.');
      }

      const type = (response.headers.get('content-type') || '').toLowerCase();
      if (!type.includes('application/json')) {
        throw new Error('Сервер вернул некорректный ответ.');
      }

      try {
        return await response.json();
      } catch {
        throw new Error('Сервер вернул некорректный ответ.');
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Сервер не ответил вовремя. Попробуйте ещё раз.');
      }
      if (error instanceof TypeError) {
        throw new Error(
          'Нет связи с сервером. Проверьте подключение к интернету.'
        );
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  getData() {
    return this.request('alldata');
  }

  getHallConfig(seanceId, date) {
    return this.request(`hallconfig?seanceId=${seanceId}&date=${date}`);
  }

  login(login, password) {
    const body = new FormData();
    body.set('login', login);
    body.set('password', password);
    return this.request('login', { method: 'POST', body });
  }

  addHall(name) {
    const body = new FormData();
    body.set('hallName', name);
    return this.request('hall', { method: 'POST', body });
  }

  removeHall(id) {
    return this.request(`hall/${id}`, { method: 'DELETE' });
  }

  saveHallConfig(id, rows, places, config) {
    const body = new FormData();
    body.set('rowCount', rows);
    body.set('placeCount', places);
    body.set('config', JSON.stringify(config));
    return this.request(`hall/${id}`, { method: 'POST', body });
  }

  savePrices(id, standart, vip) {
    const body = new FormData();
    body.set('priceStandart', standart);
    body.set('priceVip', vip);
    return this.request(`price/${id}`, { method: 'POST', body });
  }

  setHallOpen(id, open) {
    const body = new FormData();
    body.set('hallOpen', open);
    return this.request(`open/${id}`, { method: 'POST', body });
  }

  addFilm(formData) {
    return this.request('film', { method: 'POST', body: formData });
  }

  removeFilm(id) {
    return this.request(`film/${id}`, { method: 'DELETE' });
  }

  addSeance(hallId, filmId, time) {
    const body = new FormData();
    body.set('seanceHallid', hallId);
    body.set('seanceFilmid', filmId);
    body.set('seanceTime', time);
    return this.request('seance', { method: 'POST', body });
  }

  removeSeance(id) {
    return this.request(`seance/${id}`, { method: 'DELETE' });
  }

  createTickets(seanceId, date, tickets) {
    const body = new FormData();
    body.set('seanceId', seanceId);
    body.set('ticketDate', date);
    body.set('tickets', JSON.stringify(tickets));
    return this.request('ticket', { method: 'POST', body });
  }
}

import CinemaApi from './api.js';
import { $, formatSeats, readStore, writeStore } from './utils.js';

const api = new CinemaApi();
const booking = readStore('booking');

if (!booking || !Array.isArray(booking.seats) || !booking.seats.length) {
  location.replace('index.html');
} else {
  const button = $('#pay-submit');

  $('#pay-film').textContent = booking.filmName;
  $('#pay-places').textContent = formatSeats(booking.seats);
  $('#pay-hall').textContent = booking.hallName;
  $('#pay-time').textContent = booking.time;
  $('#pay-total').textContent = booking.total;

  button.addEventListener('click', async () => {
    button.disabled = true;

    try {
      const response = await api.createTickets(booking.seanceId, booking.date, booking.seats);
      if (!response.success) throw new Error(response.error);

      const tickets = Array.isArray(response.result)
        ? response.result
        : response.result && Array.isArray(response.result.tickets)
          ? response.result.tickets
          : [];

      if (!tickets.length) throw new Error('Не удалось получить билеты');

      writeStore('tickets', tickets);
      location.href = 'ticket.html';
    } catch (error) {
      alert(error.message || 'Не удалось получить код бронирования');
      button.disabled = false;
    }
  });
}

import { $, formatDate, formatSeats, plural, readStore } from './utils.js';

const tickets = readStore('tickets');

if (!Array.isArray(tickets) || !tickets.length) {
  location.replace('index.html');
} else {
  const first = tickets[0];
  const seats = tickets.map((ticket) => ({
    row: Number(ticket.ticket_row),
    place: Number(ticket.ticket_place)
  }));
  const total = tickets.reduce((sum, ticket) => sum + Number(ticket.ticket_price), 0);

  $('#ticket-film').textContent = first.ticket_filmname;
  $('#ticket-places').textContent = formatSeats(seats);
  $('#ticket-hall').textContent = first.ticket_hallname;
  $('#ticket-time').textContent = first.ticket_time;

  const text = [
    `Код бронирования: ${tickets.map((ticket) => ticket.id).join(', ')}`,
    `Дата: ${formatDate(first.ticket_date)}`,
    `Время: ${first.ticket_time}`,
    `Фильм: ${first.ticket_filmname}`,
    `Зал: ${first.ticket_hallname}`,
    ...tickets.map((ticket) => `Ряд ${ticket.ticket_row}, место ${ticket.ticket_place}`),
    `Стоимость: ${total} ${plural(total, ['рубль', 'рубля', 'рублей'])}`,
    'Билет действителен строго на свой сеанс'
  ].join('\n');

  const qr = window.QRCreator(text, { image: 'SVG' });

  if (qr.error) {
    alert('Не удалось сформировать QR-код');
  } else {
    $('#ticket-qr').append(qr.result);
  }
}

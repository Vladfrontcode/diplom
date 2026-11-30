import CinemaApi from './api.js';
import { $ } from './utils.js';

const api = new CinemaApi();

if (sessionStorage.getItem('admin')) {
  location.replace('admin.html');
} else {
  const form = $('#login-form');
  const button = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;

    try {
      const response = await api.login(form.elements.login.value, form.elements.password.value);
      if (!response.success) throw new Error(response.error);

      sessionStorage.setItem('admin', '1');
      location.href = 'admin.html';
    } catch (error) {
      alert(error.message || 'Неверный логин или пароль');
      button.disabled = false;
    }
  });
}

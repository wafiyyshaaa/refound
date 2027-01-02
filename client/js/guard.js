// Simulasi login di browser. Pengamanan sebenarnya harus dicek di PHP.
const loggedIn = localStorage.getItem('refoundLogin') === '1';
const page = location.pathname.split('/').pop();
const protectedPages = ['report-item.html', 'claim.html', 'my-reports.html', 'claim-history.html', 'admin.html'];

if (!loggedIn && protectedPages.includes(page)) {
  location.replace(`login.html?next=${encodeURIComponent(page + location.search)}`);
}

document.addEventListener('DOMContentLoaded', () => {
  const account = document.getElementById('account');
  if (account) {
    account.addEventListener('click', () => {
      localStorage.removeItem('refoundLogin');
      fetch('../../server/index.php?action=logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true });
    });
    if (!loggedIn) account.textContent = 'Masuk';
  }
  if (!loggedIn) document.querySelectorAll('[data-auth]').forEach((el) => el.remove());
});

const methods = {
  items: 'GET', 'my-items': 'GET', 'my-claims': 'GET', me: 'GET', 'admin-data': 'GET',
  'item-update': 'PUT', 'item-returned': 'PATCH', 'item-delete': 'DELETE', 'admin-action': 'PATCH',
};

async function api(action, data = {}) {
  let method = methods[action] || 'POST';
  if (action === 'admin-action' && data.value === 'delete') method = 'DELETE';
  const options = { method };
  if (method !== 'GET') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(data);
  }
  let response;
  let result;
  try {
    response = await fetch(`../../server/index.php?action=${action}`, options);
    result = await response.json();
  } catch {
    throw new Error('Server tidak bisa dihubungi. Periksa koneksi lalu muat ulang halaman.');
  }
  if (response.status === 401) {
    localStorage.removeItem('refoundLogin');
    location.href = 'login.html';
  }
  if (!response.ok) throw new Error(result.message);
  return result;
}

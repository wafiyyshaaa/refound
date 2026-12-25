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

async function api(action, data = {}) {
  const response = await fetch(`../../server/index.php?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (response.status === 401) {
    localStorage.removeItem('refoundLogin');
    location.href = 'login.html';
  }
  if (!response.ok) throw new Error(result.message);
  return result;
}

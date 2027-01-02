const form = document.querySelector('#loginForm, #registerForm');
const message = document.querySelector('#message');
const action = form.id === 'registerForm' ? 'register' : 'login';

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));

  if (action === 'register' && data.password !== data.confirm) {
    message.textContent = 'Konfirmasi password tidak sama.';
    return;
  }

  if (action === 'register' && data.password.length < 8) {
    message.textContent = 'Password minimal 8 karakter.';
    return;
  }

  const submit = form.querySelector('[type="submit"], button:not([type])');
  submit.disabled = true;
  message.textContent = 'Memproses...';

  let result;
  try {
    const response = await fetch(`../../server/index.php?action=${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    result = await response.json();
    if (!response.ok) {
      message.textContent = result.message;
      submit.disabled = false;
      return;
    }
  } catch {
    message.textContent = 'API tidak bisa dihubungi. Jalankan server PHP, bukan Go Live.';
    submit.disabled = false;
    return;
  }

  if (action === 'register') {
    location.href = 'login.html';
    return;
  }
  localStorage.setItem('refoundLogin', '1');
  const next = new URLSearchParams(location.search).get('next');
  location.href = /^[a-z-]+\.html(\?.*)?$/.test(next || '') ? next : result.role === 'admin' ? 'admin.html' : 'dashboard.html';
});

// Ikon mata untuk melihat password
const eye = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';

form.querySelectorAll('input[type="password"]').forEach((input) => {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'relative';
  input.before(wrapper);

  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'position:absolute;right:14px;top:50%;transform:translateY(-40%);cursor:pointer';
  input.style.paddingRight = '48px';
  wrapper.append(input, button);

  const update = () => {
    const visible = input.type === 'text';
    button.innerHTML = eye + (visible ? '' : '<path d="M3 3l18 18"/>') + '</svg>';
    button.setAttribute('aria-label', visible ? 'Sembunyikan password' : 'Tampilkan password');
  };
  button.addEventListener('click', () => {
    input.type = input.type === 'password' ? 'text' : 'password';
    update();
  });
  update();
});

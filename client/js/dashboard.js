const byId = (id) => document.getElementById(id);
const shortDate = (date) => new Date(date).toLocaleDateString('id-ID', { dateStyle: 'medium' });

function make(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function itemCard(item) {
  const found = item.type === 'found';
  const card = make('a', 'block bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg');
  card.href = found ? 'found-items.html' : 'lost-items.html';
  if (item.image) {
    const image = make('img', 'w-full h-56 object-contain bg-gray-100');
    image.src = item.image;
    image.alt = item.name;
    card.append(image);
  } else {
    card.append(make('div', 'h-56 bg-gray-100 flex items-center justify-center text-xs text-gray-500', 'Tanpa foto'));
  }
  const body = make('div', 'p-4');
  body.append(
    make('span', `text-xs px-3 py-1 rounded-full font-semibold ${found ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`, found ? 'Found' : 'Lost'),
    make('h3', 'font-bold mt-3', item.name),
    make('p', 'text-xs text-gray-500 mt-2', item.location));
  card.append(body);
  return card;
}

function tableRow(text) {
  const row = make('tr', '');
  const cell = make('td', 'px-6 py-5 text-gray-500', text);
  cell.colSpan = 5;
  row.append(cell);
  return row;
}

api('items').then((items) => {
  byId('stat-total').textContent = items.length;
  byId('stat-lost').textContent = items.filter((item) => item.type === 'lost').length;
  byId('stat-found').textContent = items.filter((item) => item.type === 'found').length;
  byId('stat-returned').textContent = items.filter((item) => item.status === 'Dikembalikan').length;
  byId('recent-items').replaceChildren(...(items.length
    ? items.filter((item) => item.status !== 'Dikembalikan').slice(0, 8).map(itemCard)
    : [make('p', 'col-span-full text-sm text-gray-500', 'Belum ada barang terverifikasi.')]));
}).catch((error) => {
  byId('recent-items').replaceChildren(make('p', 'col-span-full text-sm text-red-600', error.message));
});

if (loggedIn) {
  api('me').then((user) => {
    byId('user-name').textContent = user.name;
    byId('user-role').textContent = user.role === 'admin' ? 'Admin' : 'Pengguna';
    byId('avatar').textContent = user.name.charAt(0).toUpperCase();
    byId('greeting').textContent = ` back, ${user.name}`;
  }).catch(() => {});

  api('my-items').then((items) => {
    const labels = {
      pending: ['Pending', 'bg-yellow-100 text-yellow-700'],
      approved: ['Approved', 'bg-green-100 text-green-700'],
      rejected: ['Rejected', 'bg-red-100 text-red-600'],
    };
    byId('my-recent').replaceChildren(...(items.length ? items.slice(0, 3).map((item) => {
      const row = make('tr', '');
      row.append(make('td', 'px-6 py-5 font-semibold', item.name));
      [item.category, shortDate(item.date), item.location].forEach((text) => row.append(make('td', 'px-6 py-5 text-gray-500', text)));
      const [text, color] = labels[item.verificationStatus];
      const cell = make('td', 'px-6 py-5');
      cell.append(make('span', `${color} px-3 py-1.5 rounded-full text-xs font-semibold`, text));
      row.append(cell);
      return row;
    }) : [tableRow('Belum ada laporan.')]));
  }).catch((error) => byId('my-recent').replaceChildren(tableRow(error.message)));
}

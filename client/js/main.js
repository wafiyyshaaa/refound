let pageItems = [];

const $ = (id) => document.getElementById(id);
const filters = ['category', 'location', 'status'];
const formatDate = (date) => new Date(date).toLocaleDateString('id-ID', { dateStyle: 'medium' });

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}


function showDetail(item) {
  $('detailName').textContent = item.name;
  $('detailInfo').replaceChildren(...[
    ['Kategori', item.category], ['Lokasi', item.location], ['Tanggal', formatDate(item.date)],
    ['Status', item.status], ['Deskripsi', item.description],
    ['Dilaporkan oleh', item.reporterName
      ? `${item.reporterName}, ${item.major} (${item.faculty}), semester ${item.semester}`
      : 'Belum diisi'],
  ].flatMap(([label, value]) => [element('dt', label, 'font-semibold mt-2'), element('dd', value)]));
  if ($('claim')) {
    $('claim').href = `claim.html?id=${item.id}&type=${item.type}&item=${encodeURIComponent(item.name)}`;
    $('claim').hidden = item.status !== 'Tersedia';
  }
  $('detail').showModal();
}

function render() {
  const keyword = $('search').value.trim().toLowerCase();
  const result = pageItems.filter((item) =>
    `${item.name} ${item.description}`.toLowerCase().includes(keyword) &&
    filters.every((key) => !$(key).value || item[key] === $(key).value));

  $('count').textContent = result.length ? `${result.length} barang` : 'Tidak ada barang yang cocok. Coba ubah kata kunci atau filter.';
  $('list').replaceChildren(...result.map((item) => {
    const card = element('button', '', 'text-left bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-lg');
    card.type = 'button';
    card.append(
      element('span', item.status, 'text-xs font-semibold text-primary'),
      element('h2', item.name, 'font-bold mt-2'),
      element('p', `${item.location}, ${formatDate(item.date)}`, 'text-xs text-gray-500 mt-2'));
    if (item.image) {
      const image = element('img', '', 'w-full h-56 object-contain bg-gray-100 rounded-xl mb-3');
      image.src = item.image;
      image.alt = item.name;
      card.prepend(image);
    }
    card.addEventListener('click', () => showDetail(item));
    return card;
  }));
}

['search', ...filters].forEach((id) => $(id).addEventListener('input', render));
$('count').textContent = 'Memuat barang...';
api('items').then((items) => {
  pageItems = items.filter((item) => item.type === document.body.dataset.type && item.status !== 'Dikembalikan');
  filters.forEach((key) => {
    new Set(pageItems.map((item) => item[key])).forEach((value) => $(key).add(new Option(value)));
  });
  render();
}).catch((error) => { $('count').textContent = error.message; });

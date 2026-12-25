let data = [];

const filter = document.getElementById('filter');
const addStatuses = () => new Set(data.map((row) => row.status)).forEach((status) => filter.add(new Option(status)));

function render() {
  const rows = data.filter((row) => !filter.value || row.status === filter.value);
  document.getElementById('count').textContent = `${rows.length} data`;
  document.getElementById('list').replaceChildren(...rows.map((row) => {
    const li = document.createElement('li');
    li.className = 'flex justify-between items-center gap-4 p-4';
    const left = document.createElement('div');
    const name = document.createElement('p');
    const info = document.createElement('p');
    const status = document.createElement('span');
    name.textContent = row.name;
    name.className = 'font-semibold';
    info.textContent = row.info;
    info.className = 'text-xs text-gray-500 mt-1';
    status.textContent = row.status;
    status.className = 'text-sm font-semibold text-primary';
    left.append(name, info);
    li.append(left, status);
    if (row.id) {
      const remove = document.createElement('button');
      remove.textContent = 'Hapus';
      remove.className = 'text-sm text-red-500';
      remove.addEventListener('click', async () => {
        if (!confirm(`Hapus laporan "${row.name}"?`)) return;
        await api('item-delete', { id: row.id });
        location.reload();
      });
      li.append(remove);
    }
    return li;
  }));
}

filter.addEventListener('change', render);

async function start() {
  if (document.body.dataset.page === 'my-reports') {
    data = (await api('my-items')).map((item) => ({
      id: item.id,
      name: item.name,
      info: `Barang ${item.type === 'lost' ? 'hilang' : 'temuan'}, ${item.date}`,
      status: item.status,
    }));
  }
  if (document.body.dataset.page === 'claim-history') {
    data = (await api('my-claims')).map((c) => ({
      name: c.name,
      info: [c.note, c.phone && `Hubungi penemu: ${c.phone}`].filter(Boolean).join('. '),
      status: { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' }[c.status],
    }));
  }
  addStatuses();
  render();
}
start();

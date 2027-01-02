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
        remove.disabled = true;
        try {
          await api('item-delete', { id: row.id });
          location.reload();
        } catch (error) {
          alert(error.message);
          remove.disabled = false;
        }
      });
      const actions = document.createElement('div');
      actions.className = 'flex gap-3';
      if (row.status !== 'Dikembalikan') {
        const change = document.createElement('a');
        change.textContent = 'Ubah';
        change.href = `report-item.html?edit=${row.id}`;
        change.className = 'text-sm text-primary';
        actions.append(change);
      }
      actions.append(remove);
      if (row.canReturn) {
        const done = document.createElement('button');
        done.textContent = 'Sudah diterima';
        done.className = 'text-sm font-semibold text-primary';
        done.addEventListener('click', async () => {
          if (!confirm(`"${row.name}" sudah kamu terima kembali?`)) return;
          done.disabled = true;
          try {
            await api('item-returned', { id: row.id });
            location.reload();
          } catch (error) {
            alert(error.message);
            done.disabled = false;
          }
        });
        actions.prepend(done);
      }
      li.append(actions);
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
      info: `Barang ${item.type === 'lost' ? 'hilang' : 'temuan'}, ${item.date}. Verifikasi: ${{ pending: 'menunggu', approved: 'disetujui', rejected: 'ditolak' }[item.verificationStatus]}`,
      status: item.status,
      canReturn: item.type === 'lost' && item.status === 'Tersedia' && item.verificationStatus === 'approved',
    }));
  }
  if (document.body.dataset.page === 'claim-history') {
    data = (await api('my-claims')).map((c) => ({
      name: c.name,
      info: [c.note, c.phone && `Hubungi ${c.type === 'lost' ? 'pemilik' : 'penemu'}: ${c.phone}`].filter(Boolean).join('. '),
      status: { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' }[c.status],
    }));
  }
  addStatuses();
  render();
}
const count = document.getElementById('count');
count.textContent = 'Memuat data...';
start().catch((error) => { count.textContent = error.message; });

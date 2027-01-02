
function createElement(tag, className, content = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = content;
  return element;
}

function updateStatistics(data) {
  document.getElementById('total-reports').textContent = data.items.length;
  document.getElementById('total-claims').textContent = data.claims.length;
  document.getElementById('total-users').textContent = data.users.length;

  document.getElementById('summary').textContent =
    `${data.items.length} laporan, ${data.claims.length} klaim, ${data.users.length} pengguna`;
}

function createActionButton(label, value, target, row) {
  const styles = {
    approved: 'bg-green-100 text-green-700 hover:bg-green-200',
    rejected: 'bg-red-100 text-red-700 hover:bg-red-200',
    activate: 'bg-green-100 text-green-700 hover:bg-green-200',
    deactivate: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200',
    delete: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    admin: 'bg-purple-100 text-purple-700 hover:bg-purple-200',
    user: 'bg-blue-100 text-blue-700 hover:bg-blue-200'
  };

  const button = createElement(
    'button',
    `px-3 py-2 rounded-lg text-xs font-semibold transition ${styles[value] || 'bg-gray-100'}`
  , label);

  button.addEventListener('click', async () => {
    const question = target === 'user'
      ? (value === 'delete'
        ? `Hapus akun ${row.email}? Semua laporan dan klaimnya ikut terhapus.`
        : `${label} untuk ${row.email}?`)
      : (value === 'delete' ? 'Yakin ingin menghapus laporan ini?' : '');

    if (question && !confirm(question)) {
      return;
    }

    button.disabled = true;

    try {
      await api('admin-action', {
        target,
        id: row.id,
        value,
        note: button.closest('li').querySelector('input')?.value || ''
      });

      await load();
    } catch (error) {
      alert(error.message);
      button.disabled = false;
    }
  });

  return button;
}

function renderList(target, rows, describe, actions) {
  const container = document.getElementById(target + 's');
  container.replaceChildren();

  if (!rows.length) {
    container.append(
      createElement(
        'li',
        'py-8 text-center text-sm text-gray-400',
        'Belum ada data.'
      )
    );
    return;
  }

  rows.forEach((row) => {
    const card = createElement(
      'li',
      'bg-white border border-gray-100 rounded-xl p-5 mt-3 shadow-sm hover:shadow-md transition'
    );

    const description = createElement(
      'p',
      'text-sm text-gray-700 leading-6 whitespace-pre-line',
      describe(row)
    );

    card.append(description);

    const actionContainer = createElement(
      'div',
      'flex flex-wrap gap-2 mt-4'
    );

    if (target === 'claim' && row.status === 'pending') {
      const note = createElement('input', 'w-full mt-3 rounded-xl border border-gray-200 px-3 py-2 text-sm');
      note.placeholder = 'Catatan untuk pemohon (opsional)';
      note.setAttribute('aria-label', 'Catatan admin');
      card.append(note);
    }

    actions(row).forEach(([label, value]) => {
      actionContainer.append(
        createActionButton(label, value, target, row)
      );
    });

    if (actions(row).length) {
      card.append(actionContainer);
    }

    container.append(card);
  });
}

async function load() {
  const summary = document.getElementById('summary');
  summary.textContent = 'Memuat data admin...';

  try {
    const data = await api('admin-data');

    updateStatistics(data);

    renderList(
      'item',
      data.items,
      (item) =>
        `${item.name} (${item.type})\nPelapor: ${item.reporter}\nLokasi: ${item.location}\nDeskripsi: ${item.description}\nVerifikasi: ${item.verification} | Status: ${item.status}`,
      (item) => [
        ...(item.verification !== 'approved'
          ? [['Setujui', 'approved']]
          : []),
        ...(item.verification !== 'rejected'
          ? [['Tolak', 'rejected']]
          : []),
        ['Hapus', 'delete']
      ]
    );

    renderList(
      'claim',
      data.claims,
      (claim) =>
        `${claim.name}\nJenis: ${claim.type === 'lost' ? 'Penemuan barang hilang' : 'Klaim barang temuan'}\nPemohon: ${claim.claimant}\nKeterangan: ${claim.proof}\nStatus: ${claim.status}${claim.note ? `\nCatatan: ${claim.note}` : ''}`,
      (claim) =>
        claim.status === 'pending'
          ? [
              ['Terima Klaim', 'approved'],
              ['Tolak Klaim', 'rejected']
            ]
          : []
    );

    renderList(
      'user',
      data.users,
      (user) =>
        `${user.name}\nEmail: ${user.email}\nRole: ${user.role}\nAkun: ${user.active ? 'aktif' : 'nonaktif'}`,
      (user) => [
        [
          user.role === 'admin' ? 'Jadikan User' : 'Jadikan Admin',
          user.role === 'admin' ? 'user' : 'admin'
        ],
        user.active ? ['Nonaktifkan', 'deactivate'] : ['Aktifkan', 'activate'],
        ['Hapus', 'delete']
      ]
    );

  } catch (error) {
    summary.textContent = `Gagal memuat data: ${error.message}`;
  }
}

load();

// NAVIGASI MENU ADMIN
document.addEventListener('DOMContentLoaded', () => {
  const menus = document.querySelectorAll('.admin-menu');
  const panels = document.querySelectorAll('.page-panel');

  menus.forEach((menu) => {
    menu.addEventListener('click', (event) => {
      event.preventDefault();

      const target = menu.dataset.page;

      // Sembunyikan semua halaman
      panels.forEach((panel) => {
        panel.classList.remove('active');
      });

      // Tampilkan halaman yang dipilih
      const selectedPanel = document.getElementById(target);

      if (selectedPanel) {
        selectedPanel.classList.add('active');
      }

      // Ubah menu yang aktif
      menus.forEach((item) => {
        item.classList.remove('active');
      });

      menu.classList.add('active');
    });
  });
});
function list(target, rows, describe, actions) {
  document.getElementById(target + 's').replaceChildren(...rows.map((row) => {
    const li = document.createElement('li');
    li.className = 'bg-white border border-gray-100 rounded-xl p-4 mt-3';
    const text = document.createElement('p');
    text.textContent = describe(row);
    li.append(text);
    actions(row).forEach(([label, value]) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.className = 'text-sm font-semibold text-primary mr-4 mt-2';
      button.addEventListener('click', async () => {
        if (value === 'delete' && !confirm('Hapus laporan ini?')) return;
        try {
          await api('admin-action', { target, id: row.id, value });
          load();
        } catch (error) { alert(error.message); }
      });
      li.append(button);
    });
    return li;
  }));
}

async function load() {
  try {
    const d = await api('admin-data');
    document.getElementById('summary').textContent = `${d.items.length} laporan, ${d.claims.length} klaim, ${d.users.length} pengguna`;
    list('item', d.items, (i) => `${i.name} (${i.type}), ${i.location}. ${i.description} [${i.verification}, ${i.status}]`,
      (i) => [['Setujui', 'approved'], ['Tolak', 'rejected'], ['Hapus', 'delete']]);
    list('claim', d.claims, (c) => `${c.name}, oleh ${c.claimant}. Bukti: ${c.proof} [${c.status}]`,
      (c) => c.status === 'pending' ? [['Terima', 'approved'], ['Tolak', 'rejected']] : []);
    list('user', d.users, (u) => `${u.name}, ${u.email} [${u.role}]`,
      (u) => [u.role === 'admin' ? ['Jadikan user', 'user'] : ['Jadikan admin', 'admin']]);
  } catch (error) {
    document.getElementById('summary').textContent = error.message;
  }
}
load();

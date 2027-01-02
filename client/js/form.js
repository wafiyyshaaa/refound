const form = document.getElementById('form');
const message = document.getElementById('message');
const params = new URLSearchParams(location.search);
const type = document.getElementById('type');

if (params.get('item')) {
  document.getElementById('title').textContent = `Ajukan klaim: ${params.get('item')}`;
}

const faculties = {"Tarbiyah": ["Pendidikan Agama Islam", "Pendidikan Bahasa Arab", "Tadris Bahasa Inggris"], "Ushuluddin": ["Studi Agama-Agama", "Ilmu Al-Qur’an dan Tafsir", "Aqidah dan Filsafat Islam"], "Syariah": ["Hukum Ekonomi Syariah", "Perbandingan Madzhab"], "Ekonomi dan Bisnis": ["Ekonomi Islam", "Manajemen"], "Sains dan Teknologi": ["Teknik Informatika", "Teknologi Industri Pertanian", "Agroteknologi"], "Humaniora": ["Hubungan Internasional", "Ilmu Komunikasi"], "Ilmu Kesehatan": ["Gizi", "Farmasi"], "Kedokteran": ["Kedokteran"]};

// Pilihan prodi mengikuti fakultas
function fillMajors() {
  const { faculty, major } = form.elements;
  major.replaceChildren(new Option(faculty.value ? 'Pilih prodi' : 'Pilih fakultas dulu', ''),
    ...(faculties[faculty.value] || []).map((name) => new Option(name)));
}
if (type) form.elements.faculty.addEventListener('change', fillMajors);

const editId = type && params.get('edit');

if (editId) {
  const button = form.querySelector('button');
  button.disabled = true;
  document.getElementById('title').textContent = 'Ubah laporan';
  button.textContent = 'Simpan perubahan';
  message.textContent = 'Laporan yang diubah akan diverifikasi ulang. Jenis dan foto tidak berubah.';
  // Jenis dan foto tidak bisa diubah
  type.closest('label').hidden = true;
  form.elements.image.closest('label').hidden = true;
  // guard.js memuat api() sebelum file ini
  api('my-items').then((items) => {
    const item = items.find((row) => row.id === editId);
    if (!item) {
      message.textContent = 'Laporan tidak ditemukan.';
      return;
    }
    ['name', 'category', 'location', 'date', 'time', 'phone', 'description', 'reporterName', 'faculty', 'major', 'semester'].forEach((key) => {
      form.elements[key].value = item[key] || '';
      if (key === 'faculty') fillMajors();
    });
    button.disabled = false;
  }).catch((error) => { message.textContent = error.message; });
}

if (type) {
  // Foto wajib hanya untuk barang temuan
  const setPhotoRule = () => { form.elements.image.required = !editId && type.value === 'found'; };
  type.addEventListener('change', setPhotoRule);
  setPhotoRule();
  form.elements.date.max = new Date().toLocaleDateString('en-CA');
}

if (type) {
  form.elements.name.maxLength = 100;
  form.elements.location.maxLength = 100;
  form.elements.description.maxLength = 1000;
} else {
  if (params.get('type') === 'lost') {
    document.title = 'Saya menemukan barang ini | REFOUND';
    document.getElementById('title').textContent = 'Saya menemukan barang ini';
    form.querySelector('label').firstChild.textContent = 'Di mana kamu menemukannya dan seperti apa cirinya';
    form.querySelector('button').textContent = 'Kirim keterangan';
    document.querySelector('main > a').href = 'lost-items.html';
  }
  const proof = form.querySelector('textarea');
  proof.required = true;
  proof.minLength = 10;
  proof.maxLength = 1000;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const photo = form.elements.image?.files[0];
  if (photo && photo.size > 5 * 1024 * 1024) {
    message.textContent = 'Foto terlalu besar. Pilih file di bawah 5 MB.';
    return;
  }
  if (!type) {
    // Halaman klaim: kolom teks pertama dipakai sebagai bukti kepemilikan
    const send = form.querySelector('button');
    send.disabled = true;
    message.textContent = 'Mengirim klaim...';
    try {
      await api('claim-create', { itemId: params.get('id'), proofDescription: form.querySelector('textarea').value });
      location.href = 'claim-history.html';
    } catch (error) {
      message.textContent = error.message;
      send.disabled = false;
    }
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  data.image = photo ? await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(photo);
  }) : '';

  const button = form.querySelector('button');
  button.disabled = true;
  message.textContent = 'Mengirim laporan...';
  try {
    await api(editId ? 'item-update' : 'item-create', editId ? { ...data, id: editId } : data);
    location.href = 'my-reports.html';
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
});

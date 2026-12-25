// Sementara: data belum dikirim ke API PHP.
const form = document.getElementById('form');
const message = document.getElementById('message');
const params = new URLSearchParams(location.search);
const type = document.getElementById('type');

if (params.get('item')) {
  document.getElementById('title').textContent = `Ajukan klaim: ${params.get('item')}`;
}

if (type) {
  // Foto wajib hanya untuk barang temuan
  const setPhotoRule = () => { form.elements.image.required = type.value === 'found'; };
  type.addEventListener('change', setPhotoRule);
  setPhotoRule();
  form.elements.date.max = new Date().toLocaleDateString('en-CA');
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
    try {
      await api('claim-create', { itemId: params.get('id'), proofDescription: form.querySelector('textarea').value });
      location.href = 'claim-history.html';
    } catch (error) {
      message.textContent = error.message;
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
  try {
    await api('item-create', data);
    location.href = 'my-reports.html';
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
});

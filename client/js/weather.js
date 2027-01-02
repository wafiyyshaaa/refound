// API publik Open-Meteo: cuaca sekitar kampus UNIDA Gontor, Mantingan
(async () => {
  const box = document.getElementById('weather');
  try {
    const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-7.368920&longitude=111.171802&current=temperature_2m,precipitation', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const { current } = await response.json();
    const advice = current.precipitation > 0
      ? 'Sedang hujan, amankan barang bawaanmu.'
      : 'Tidak hujan. Jangan lupa cek barang bawaanmu.';
    box.textContent = `Cuaca kampus: ${Math.round(current.temperature_2m)}°C. ${advice} (Sumber: Open-Meteo)`;
  } catch {
    box.textContent = 'Cuaca kampus belum bisa dimuat. Fitur lain tetap bisa dipakai.';
  }
})();

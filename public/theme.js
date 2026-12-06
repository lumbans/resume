// Terapkan tema tersimpan; bawaan gelap sebelum halaman digambar.
(function () {
  try {
    var stored = localStorage.getItem('theme');
    if (stored === 'dark' || !stored) document.documentElement.classList.add('dark');
  } catch (e) {}
})();

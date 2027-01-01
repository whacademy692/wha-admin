/* Runs before the page is drawn: the teacher's theme and sidebar choice are in place from the first frame (no colour flash). */
(function () {
  try {
    var t = localStorage.getItem('wha:tn:theme');
    document.documentElement.setAttribute('data-theme', /^(indigo|teal|plum|sand)$/.test(t || '') ? t : 'indigo');
  } catch (e) { /* private mode */ }
})();

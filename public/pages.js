/* The one thing that moves on the plain pages: light or dark, remembered for the app as well. */
(function () {
  var r = document.documentElement;
  try {
    var t = localStorage.getItem('ll.theme');
    if (t === 'light' || t === 'dark') r.dataset.theme = t;
  } catch (e) {}
  addEventListener('DOMContentLoaded', function () {
    document.getElementById('thm').onclick = function () {
      var dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches,
        v = dark ? 'light' : 'dark';
      r.dataset.theme = v;
      try {
        localStorage.setItem('ll.theme', v);
      } catch (e) {}
    };
  });
})();

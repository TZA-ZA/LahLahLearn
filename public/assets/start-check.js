/* Runs before the app and stays plain, so that every browser understands it. When the app cannot start (a very old
   browser, a file that did not arrive), the loading screen says so instead of waiting for ever. */
(function () {
  var WORDS = {
    en: ['LahLahLearn could not start.', 'This takes longer than usual.', 'Please check the internet and try again. On an old phone or tablet, an update of its system can help.', 'Try again'],
    ms: ['LahLahLearn tidak dapat dibuka.', 'Ini mengambil masa lebih lama daripada biasa.', 'Sila semak internet dan cuba lagi. Pada telefon atau tablet lama, kemas kini sistemnya mungkin membantu.', 'Cuba lagi'],
    zh: ['LahLahLearn 无法打开。', '这次比平时慢一些。', '请检查网络，然后再试一次。旧手机或平板可以试试更新系统。', '再试一次']
  };
  var lang = 'en';
  try {
    lang = localStorage.getItem('ll.lang') || lang;
  } catch (e) {}
  var w = WORDS[lang] || WORDS.en;

  function tell(broken) {
    var splash = document.getElementById('splash');
    if (!splash) return;
    var old = document.getElementById('sp-help');
    if (old) old.parentNode.removeChild(old);
    var box = document.createElement('div'),
      title = document.createElement('b'),
      text = document.createElement('p'),
      button = document.createElement('button');
    box.id = 'sp-help';
    box.setAttribute('role', 'alert');
    title.appendChild(document.createTextNode(broken ? w[0] : w[1]));
    text.appendChild(document.createTextNode(w[2]));
    button.appendChild(document.createTextNode(w[3]));
    button.onclick = function () {
      location.reload();
    };
    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(button);
    splash.removeAttribute('aria-hidden');
    splash.firstElementChild.appendChild(box);
  }

  window.addEventListener(
    'error',
    function (e) {
      // a script of the app that does not load or does not run; a picture that is missing does not stop anything
      var t = e.target;
      if (t && t !== window && t.tagName !== 'SCRIPT') return;
      setTimeout(function () {
        tell(true);
      }, 1500);
    },
    true
  );
  window.addEventListener('unhandledrejection', function () {
    setTimeout(function () {
      tell(true);
    }, 6000);
  });
  setTimeout(function () {
    if (!document.getElementById('sp-help')) tell(false);
  }, 20000);
})();

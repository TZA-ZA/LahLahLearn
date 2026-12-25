let APPTR;

export const LNG = () => {
  try {
    return APPTR ? APPTR.lang() : 'en';
  } catch (e) {
    return 'en';
  }
};

export const T_ = x => {
  try {
    return APPTR && LNG() !== 'en' ? APPTR.tr(String(x)) : x;
  } catch (e) {
    return x;
  }
};

/* a sentence with something in the middle: L('Tap the {c} balloon', { c: '<b>GREEN</b>' }) */
export const L = (t, v) => String(T_(t)).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

export function init() {
  /* ================= language: use the app's dictionary (Bahasa Melayu or Chinese) when the journey runs inside LahLahLearn ================= */
  /* opened on its own on the live site: go through the app so the 'one lesson first' rule applies */
  try {
    if (window.parent === window && /(^|\.)lahlahlearn\.(com|netlify\.app)$/.test(location.hostname) && !/[?&]demo\b/.test(location.search))
      location.replace('/#journey');
  } catch (e) {}
  APPTR = (() => {
    try {
      const t = window.parent !== window && window.parent.LL_TR;
      return t && typeof t.tr === 'function' ? t : null;
    } catch (e) {
      return null;
    }
  })();
  (() => {
    if (!APPTR || LNG() === 'en') return;
    document.documentElement.lang = LNG() === 'zh' ? 'zh-Hans' : 'ms';
    const done = new WeakMap(),
      AT = ['aria-label', 'title', 'placeholder', 'alt'];
    let busy = false,
      tm = 0;
    const walk = root => {
      busy = true;
      try {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
          acceptNode: n => {
            const p = n.parentNode;
            return p && /^(SCRIPT|STYLE)$/.test(p.nodeName) ? 2 : 1;
          },
        });
        let n;
        while ((n = w.nextNode())) {
          const r = done.get(n),
            o = r && n.data === r.t ? r.o : n.data,
            t = T_(o);
          if (t !== n.data) n.data = t;
          if (t !== o) done.set(n, { o, t });
        }
        if (root.querySelectorAll)
          root.querySelectorAll(AT.map(a => '[' + a + ']').join(',')).forEach(e =>
            AT.forEach(a => {
              const v = e.getAttribute(a);
              if (v) {
                const t = T_(v);
                if (t !== v) e.setAttribute(a, t);
              }
            }),
          );
      } finally {
        busy = false;
      }
    };
    /* soon after a change, but never put off by the next one: in a moving world something changes all the time */
    const go = () => {
      tm ||= setTimeout(() => {
        tm = 0;
        walk(document.body);
      }, 20);
    };
    const start = () => {
      walk(document.body);
      new MutationObserver(() => {
        if (!busy) go();
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    };
    if (document.body) start();
    else addEventListener('DOMContentLoaded', start);
  })();
}

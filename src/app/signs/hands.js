export function handSVG(n, s = 84) {
  const one = k => {
    const up = [0, 0, 0, 0, 0].map((_, i) => i < k),
      F = [
        [16, 0],
        [27, 0],
        [38, 0],
        [49, 0],
      ];
    let g = '<rect x="12" y="40" width="46" height="32" rx="14" fill="var(--mint)" stroke="var(--brand)" stroke-width="2"/>';
    F.forEach(([x], i) => {
      const h = up[i] ? 34 : 10,
        y = up[i] ? 8 : 36;
      g += `<rect x="${x}" y="${y}" width="9" height="${h + (up[i] ? 0 : 6)}" rx="4.5" fill="${up[i] ? 'var(--brand2)' : 'var(--mint)'}" stroke="var(--brand)" stroke-width="2"/>`;
    });
    g += `<rect x="2" y="${up[4] ? 28 : 46}" width="9" height="${up[4] ? 22 : 12}" rx="4.5" fill="${up[4] ? 'var(--brand2)' : 'var(--mint)'}" stroke="var(--brand)" stroke-width="2" transform="rotate(${up[4] ? -18 : -35} 7 56)"/>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 70 80" aria-hidden="true">${g}</svg>`;
  };
  return n <= 5 ? one(n) : `<span class="row" style="gap:6px;flex-wrap:nowrap">${one(5)}${one(n - 5)}</span>`;
}

export const SGI = {
  yes: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="60" r="46" fill="#5fcf8a"/></g><ellipse cx="40" cy="36" rx="16" ry="8" fill="#fff" opacity="0.55" transform="rotate(-30 40 36)"/><path d="M36 62l16 16 32-36" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="60" r="46" fill="#ff7b7b"/></g><ellipse cx="40" cy="36" rx="16" ry="8" fill="#fff" opacity="0.55" transform="rotate(-30 40 36)"/><path d="M40 40l40 40M80 40L40 80" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  please:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#ffd860"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><circle cx="42" cy="56" r="9" fill="#5a3a26"/><circle cx="78" cy="56" r="9" fill="#5a3a26"/><circle cx="39" cy="52" r="3.4" fill="#fff"/><circle cx="75" cy="52" r="3.4" fill="#fff"/><circle cx="45" cy="59" r="1.8" fill="#fff"/><circle cx="81" cy="59" r="1.8" fill="#fff"/><path d="M50 80q10 7 20 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><polygon points="98.0,13.0 100.4,18.8 106.6,19.2 101.8,23.2 103.3,29.3 98.0,26.0 92.7,29.3 94.2,23.2 89.4,19.2 95.6,18.8" fill="#fff" stroke-linejoin="round" stroke="#fff" stroke-width="5"/><polygon points="24.0,18.0 25.5,21.9 29.7,22.1 26.5,24.8 27.5,28.9 24.0,26.6 20.5,28.9 21.5,24.8 18.3,22.1 22.5,21.9" fill="#fff" stroke-linejoin="round" stroke="#fff" stroke-width="5"/></svg>',
  thanks:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="22" y="54" width="76" height="50" rx="10" fill="#ff8fb3"/><rect x="16" y="40" width="88" height="22" rx="9" fill="#ff6b9a"/><rect x="53" y="40" width="14" height="64" fill="#ffd25a"/><ellipse cx="46" cy="30" rx="16" ry="11" fill="#ffd25a" transform="rotate(-20 46 30)"/><ellipse cx="74" cy="30" rx="16" ry="11" fill="#ffd25a" transform="rotate(20 74 30)"/><circle cx="60" cy="38" r="7" fill="#ffb800"/></g></svg>',
  sorry:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#ffb3c9"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M32 62q10 -8 20 0M68 62q10 -8 20 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 50l18-7M88 50l-18-7" fill="none" stroke="#5a3a26" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 88q10 -8 20 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(-35 86 78)"><rect x="74" y="71" width="26" height="12" rx="6" fill="#ffe0b0" stroke="#e8b878" stroke-width="2"/><rect x="83" y="71" width="8" height="12" fill="#f4c88a"/></g></svg>',
  help: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="60" r="34" fill="none" stroke="#fff" stroke-width="24"/><circle cx="60" cy="60" r="34" fill="none" stroke="#ff6b6b" stroke-width="24" stroke-dasharray="26.7 26.7" stroke-dashoffset="13.3"/></g><circle cx="60" cy="60" r="46" fill="none" stroke="#e24b4b" stroke-width="2" opacity=".35"/></svg>',
  more: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="60" r="46" fill="#ffb84a"/></g><ellipse cx="40" cy="36" rx="16" ry="8" fill="#fff" opacity="0.55" transform="rotate(-30 40 36)"/><path d="M60 34v52M34 60h52" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  done: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="28" y="16" width="7" height="92" rx="3.5" fill="#9b6a43"/></g><g filter="url(#sgpf)"><path d="M35 24h52v36H35z" fill="#fff"/></g><g transform="translate(-5 -2)"><rect x="40" y="26" width="12" height="12" fill="#3b3b52"/><rect x="40" y="38" width="12" height="12" fill="#fff"/><rect x="40" y="50" width="12" height="12" fill="#3b3b52"/><rect x="52" y="26" width="12" height="12" fill="#fff"/><rect x="52" y="38" width="12" height="12" fill="#3b3b52"/><rect x="52" y="50" width="12" height="12" fill="#fff"/><rect x="64" y="26" width="12" height="12" fill="#3b3b52"/><rect x="64" y="38" width="12" height="12" fill="#fff"/><rect x="64" y="50" width="12" height="12" fill="#3b3b52"/><rect x="76" y="26" width="12" height="12" fill="#fff"/><rect x="76" y="38" width="12" height="12" fill="#3b3b52"/><rect x="76" y="50" width="12" height="12" fill="#fff"/></g><circle cx="31.5" cy="14" r="6" fill="#ffd25a"/></svg>',
  stop: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><polygon points="103.4,78.0 78.0,103.4 42.0,103.4 16.6,78.0 16.6,42.0 42.0,16.6 78.0,16.6 103.4,42.0" fill="#ff5a5a" stroke-linejoin="round" stroke="#ff5a5a" stroke-width="4"/></g><rect x="30" y="52" width="60" height="16" rx="8" fill="#fff"/></svg>',
  wait: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="22" y="10" width="76" height="11" rx="5.5" fill="#a06b43"/><rect x="22" y="99" width="76" height="11" rx="5.5" fill="#a06b43"/><path d="M32 21h56L66 60l22 39H32l22-39z" fill="#d4efff"/></g><path d="M42 27h36L60 55z" fill="#ffd25a"/><path d="M38 96q22-26 44 0z" fill="#ffd25a"/><ellipse cx="44" cy="38" rx="4" ry="12" fill="#fff" opacity="0.6" transform="rotate(10 44 38)"/></svg>',
  good: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><polygon points="60.0,12.0 72.9,40.2 103.7,43.8 80.9,64.8 87.0,95.2 60.0,80.0 33.0,95.2 39.1,64.8 16.3,43.8 47.1,40.2" fill="#ffcf3a" stroke-linejoin="round" stroke="#ffcf3a" stroke-width="5"/></g><ellipse cx="46" cy="38" rx="9" ry="5" fill="#fff" opacity="0.55" transform="rotate(-30 46 38)"/><path d="M48 62q12 12 24 0" fill="none" stroke="#5a3a26" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="54" r="3.6" fill="#5a3a26"/><circle cx="72" cy="54" r="3.6" fill="#5a3a26"/><ellipse cx="42" cy="64" rx="5" ry="3" fill="#ff8fa0" opacity=".6"/><ellipse cx="78" cy="64" rx="5" ry="3" fill="#ff8fa0" opacity=".6"/></svg>',
  play: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="60" r="44" fill="#fff"/></g><path d="M60 60L60.0 16.0A44 44 0 0 1 98.1 38.0Z" fill="#ff7a9a"/><path d="M60 60L98.1 38.0A44 44 0 0 1 98.1 82.0Z" fill="#ffd25a"/><path d="M60 60L98.1 82.0A44 44 0 0 1 60.0 104.0Z" fill="#6cc4ff"/><path d="M60 60L60.0 104.0A44 44 0 0 1 21.9 82.0Z" fill="#ffffff"/><path d="M60 60L21.9 82.0A44 44 0 0 1 21.9 38.0Z" fill="#7fe08a"/><path d="M60 60L21.9 38.0A44 44 0 0 1 60.0 16.0Z" fill="#ffa45a"/><circle cx="60" cy="60" r="7" fill="#fff"/><ellipse cx="42" cy="38" rx="10" ry="5" fill="#fff" opacity="0.45" transform="rotate(-30 42 38)"/></svg>',
  friend:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="40" cy="68" r="28" fill="#ffb870"/><circle cx="80" cy="60" r="28" fill="#8fd0ff"/></g><g stroke="none"></g><circle cx="32" cy="64" r="3.4" fill="#5a3a26"/><circle cx="48" cy="64" r="3.4" fill="#5a3a26"/><path d="M34 76q6 6 12 0" fill="none" stroke="#5a3a26" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="72" cy="56" r="3.4" fill="#5a3a26"/><circle cx="88" cy="56" r="3.4" fill="#5a3a26"/><path d="M74 68q6 6 12 0" fill="none" stroke="#5a3a26" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 26c-10-9-22 2-10 12l10 9 10-9c12-10 0-21-10-12z" fill="#ff6b8a"/></svg>',
  family:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="20.0" y="47" width="28" height="46" rx="12.727272727272727" fill="#6aaeff"/><circle cx="34" cy="36" r="13" fill="#ffd0a0"/><circle cx="29.06" cy="36" r="2.1" fill="#5a3a26"/><circle cx="38.94" cy="36" r="2.1" fill="#5a3a26"/><path d="M30.1 40.94q3.9 3.9 7.8 0" fill="none" stroke="#5a3a26" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="72.0" y="47" width="28" height="46" rx="12.727272727272727" fill="#ff8fb3"/><circle cx="86" cy="36" r="13" fill="#ffd0a0"/><circle cx="81.06" cy="36" r="2.1" fill="#5a3a26"/><circle cx="90.94" cy="36" r="2.1" fill="#5a3a26"/><path d="M82.1 40.94q3.9 3.9 7.8 0" fill="none" stroke="#5a3a26" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="48.0" y="71" width="24" height="34" rx="10.909090909090908" fill="#ffd25a"/><circle cx="60" cy="62" r="11" fill="#ffd0a0"/><circle cx="55.82" cy="62" r="1.9000000000000001" fill="#5a3a26"/><circle cx="64.18" cy="62" r="1.9000000000000001" fill="#5a3a26"/><path d="M56.7 66.18q3.3 3.3 6.6 0" fill="none" stroke="#5a3a26" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  eat: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="48" cy="68" r="32" fill="#ff5f5f"/><circle cx="72" cy="68" r="32" fill="#ff5f5f"/><rect x="57" y="22" width="6" height="22" rx="3" fill="#8a5a3a" transform="rotate(8 60 30)"/><ellipse cx="78" cy="32" rx="15" ry="8" fill="#5fcf6a" transform="rotate(-28 78 32)"/></g><ellipse cx="40" cy="56" rx="8" ry="14" fill="#fff" opacity="0.5" transform="rotate(20 40 56)"/></svg>',
  drink:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><path d="M28 38h64l-8 66H36z" fill="#dff3ff"/></g><path d="M32 62h56l-5 42H37z" fill="#ffa64a"/><g filter="url(#sgpf)"><ellipse cx="60" cy="38" rx="32" ry="7" fill="#fff"/><rect x="66" y="6" width="9" height="44" rx="4.5" fill="#ff6b8a" transform="rotate(14 66 40)"/></g><ellipse cx="40" cy="70" rx="4" ry="14" fill="#fff" opacity="0.5" transform="rotate(8 40 70)"/></svg>',
  water:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><path d="M60 10C60 10 24 50 24 76a36 36 0 0 0 72 0C96 50 60 10 60 10z" fill="#4fb8ff"/></g><ellipse cx="44" cy="78" rx="7" ry="15" fill="#fff" opacity="0.6" transform="rotate(15 44 78)"/><path d="M52 20q-24 26 -24 50" fill="none" stroke="#fff" stroke-width="0"/></svg>',
  sleep:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><path d="M64 14A46 46 0 1 0 104 84A36 36 0 1 1 64 14z" fill="#ffd84d"/></g><ellipse cx="44" cy="70" rx="6" ry="14" fill="#fff" opacity="0.45" transform="rotate(20 44 70)"/><path d="M84 16h14l-14 14h14M96 40h10l-10 10h10" fill="none" stroke="#8fb0ff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  toilet:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="32" y="12" width="56" height="28" rx="9" fill="#dcecff"/><path d="M20 56h80l-8 28q-4 14-32 14t-32-14z" fill="#dcecff"/><rect x="46" y="96" width="28" height="14" rx="5" fill="#c7dcf5"/></g><ellipse cx="60" cy="56" rx="40" ry="11" fill="#b4d2f4"/><rect x="72" y="20" width="10" height="7" rx="3.5" fill="#8fb4e0"/></svg>',
  school:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><g transform="rotate(40 60 60)"><rect x="49" y="18" width="22" height="64" fill="#ffd25a"/><path d="M49 82h22l-11 22z" fill="#ffe0b8"/><path d="M55.5 94h9L60 104z" fill="#5a3a26"/><rect x="49" y="10" width="22" height="12" rx="5" fill="#ff8fa8"/><rect x="49" y="20" width="22" height="7" fill="#c8d0dc"/></g></g><ellipse cx="44" cy="40" rx="3" ry="22" fill="#fff" opacity="0.5" transform="rotate(40 44 40)"/></svg>',
  home: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="28" y="52" width="64" height="52" rx="8" fill="#ffe0a0"/><path d="M60 12L12 56h96z" fill="#ff7d6a" stroke="#ff7d6a" stroke-width="6" stroke-linejoin="round"/><rect x="51" y="70" width="20" height="34" rx="9" fill="#9a6a44"/><rect x="34" y="62" width="14" height="14" rx="4" fill="#bfe6ff"/><rect x="74" y="62" width="14" height="14" rx="4" fill="#bfe6ff"/></g><circle cx="66" cy="88" r="2" fill="#ffd25a"/></svg>',
  love: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><path d="M60 106C16 76 8 44 30 28c14-10 28-2 30 10 2-12 16-20 30-10 22 16 14 48-30 78z" fill="#ff5a82"/></g><ellipse cx="38" cy="40" rx="10" ry="6" fill="#fff" opacity="0.55" transform="rotate(-35 38 40)"/></svg>',
  me: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="30" y="62" width="60" height="46" rx="26" fill="#ff9a56"/><circle cx="60" cy="36" r="24" fill="#ffd0a0"/></g><circle cx="51" cy="35" r="3.2" fill="#5a3a26"/><circle cx="69" cy="35" r="3.2" fill="#5a3a26"/><path d="M52 45q8 7 16 0" fill="none" stroke="#5a3a26" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="45" cy="43" rx="5" ry="3" fill="#ff8fa0" opacity=".6"/><ellipse cx="75" cy="43" rx="5" ry="3" fill="#ff8fa0" opacity=".6"/><polygon points="60.0,73.0 62.9,80.0 70.5,80.6 64.8,85.5 66.5,92.9 60.0,89.0 53.5,92.9 55.2,85.5 49.5,80.6 57.1,80.0" fill="#ffe066" stroke-linejoin="round" stroke="#ffe066" stroke-width="5"/></svg>',
  you: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="52" y="62" width="60" height="46" rx="26" fill="#6aaeff"/><circle cx="82" cy="36" r="24" fill="#ffd0a0"/></g><circle cx="73" cy="35" r="3.2" fill="#5a3a26"/><circle cx="91" cy="35" r="3.2" fill="#5a3a26"/><path d="M74 45q8 7 16 0" fill="none" stroke="#5a3a26" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="67" cy="43" rx="5" ry="3" fill="#ff8fa0" opacity=".6"/><ellipse cx="97" cy="43" rx="5" ry="3" fill="#ff8fa0" opacity=".6"/><g filter="url(#sgpf)"><path d="M6 50h24v-9l18 18-18 18v-9H6z" fill="#ff7a5a"/></g></svg>',
  name: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><rect x="12" y="26" width="96" height="70" rx="14" fill="#fff4d6"/><path d="M12 40a14 14 0 0 1 14-14h68a14 14 0 0 1 14 14v14H12z" fill="#ff6b6b"/></g><circle cx="60" cy="40" r="5" fill="#fff"/><path d="M28 78q8 -12 16 0t16 0t16 0t12 0" fill="none" stroke="#8a6a58" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  learn:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="48" r="34" fill="#ffe066"/><rect x="44" y="78" width="32" height="12" rx="6" fill="#b8c2d0"/><rect x="48" y="92" width="24" height="12" rx="6" fill="#9aa6b6"/></g><ellipse cx="46" cy="36" rx="8" ry="12" fill="#fff" opacity="0.6" transform="rotate(25 46 36)"/><path d="M52 66l6-18 4 8 4-8 6 18" fill="none" stroke="#ff9a1a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 6v-0M18 20l8 6M102 20l-8 6M8 50h8M104 50h8" fill="none" stroke="#ffb800" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  happy:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#ffd84d"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M37.0 58q6.0 -10.8 12 0M71.0 58q6.0 -10.8 12 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 74q18 22 36 0z" fill="#8a3b2a"/><path d="M50 83q10 8 20 0q-10 -4 -20 0z" fill="#ff8fa0"/></svg>',
  sad: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#8fc4ff"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M32 54l18-8M88 54l-18-8" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="62" r="4.8" fill="#5a3a26"/><circle cx="78" cy="62" r="4.8" fill="#5a3a26"/><path d="M46 90q14 -12 28 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 72q6 9 0 13q-6-4 0-13z" fill="#4fb8ff"/><path d="M86 72q6 9 0 13q-6-4 0-13z" fill="#4fb8ff"/></svg>',
  angry:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#ff8a68"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M30 44l22 9M90 44l-22 9" fill="none" stroke="#7a2a1a" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="43" cy="62" r="4.8" fill="#5a3a26"/><circle cx="77" cy="62" r="4.8" fill="#5a3a26"/><path d="M46 88q14 -10 28 0" fill="none" stroke="#7a2a1a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 22l8-8M104 34l10-2M100 12l2 10" fill="none" stroke="#ff5a3a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  scared:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#c8a8ff"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><circle cx="43" cy="55" r="10.5" fill="#fff"/><circle cx="77" cy="55" r="10.5" fill="#fff"/><circle cx="43" cy="57" r="4.8" fill="#5a3a26"/><circle cx="77" cy="57" r="4.8" fill="#5a3a26"/><path d="M30 38q12-8 20-2M90 38q-12-8-20-2" fill="none" stroke="#5a3a26" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="60" cy="86" rx="8" ry="10" fill="#6a3a5a"/><path d="M96 36q6 9 0 13q-6-4 0-13z" fill="#7fd0ff"/></svg>',
  tired:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#b6c4ff"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M32 58q10 6 20 0M68 58q10 6 20 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 66q8 4 14 0M72 66q8 4 14 0" fill="none" stroke="#8a95cc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="60" cy="86" rx="9" ry="7" fill="#6a4a6a"/><path d="M90 18h12l-12 12h12M102 36h9l-9 9h9" fill="none" stroke="#7a8bff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  calm: '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#8fe3b8"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M32 58q10 8 20 0M68 58q10 8 20 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 80q10 7 20 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 22c10 0 16 6 16 16-10 0-16-6-16-16z" fill="#4fcf8a"/><path d="M98 36l10-10" stroke="#2f8f5a" stroke-width="2" fill="none"/></svg>',
  proud:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#ffb86a"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M37.0 58q6.0 -10.8 12 0M71.0 58q6.0 -10.8 12 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 76q16 16 32 0" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><polygon points="96.0,10.0 99.5,19.1 109.3,19.7 101.7,25.9 104.2,35.3 96.0,30.0 87.8,35.3 90.3,25.9 82.7,19.7 92.5,19.1" fill="#ffd93a" stroke-linejoin="round" stroke="#ffd93a" stroke-width="5"/><polygon points="22.0,13.0 23.8,17.6 28.7,17.8 24.9,20.9 26.1,25.7 22.0,23.0 17.9,25.7 19.1,20.9 15.3,17.8 20.2,17.6" fill="#fff" stroke-linejoin="round" stroke="#fff" stroke-width="5"/></svg>',
  worried:
    '<svg viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#sgpf)"><circle cx="60" cy="62" r="45" fill="#ffc9a8"/></g><ellipse cx="40" cy="38" rx="14" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 40 38)"/><ellipse cx="34" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><ellipse cx="86" cy="74" rx="8" ry="5" fill="#ff8fa0" opacity=".55"/><path d="M30 52l20-6M90 52l-20-6" fill="none" stroke="#5a3a26" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="62" r="4.8" fill="#5a3a26"/><circle cx="78" cy="62" r="4.8" fill="#5a3a26"/><path d="M46 86q5-6 9 0t9 0t9 0" fill="none" stroke="#5a3a26" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M94 30q6 9 0 13q-6-4 0-13z" fill="#6fcaff"/></svg>',
};

/* ---- Drawn hands for signs: a right hand seen from the front (palm towards you), built finger by finger,
   so every letter and number shows the real hand shape. Wrist at 0,0, fingers point up. ---- */
const HF = [
  { x: -13, y: -41, l: 35, w: 9.4 },
  { x: -4, y: -43, l: 39, w: 9.6 },
  { x: 5, y: -42, l: 36, w: 9.2 },
  { x: 13.5, y: -38, l: 28, w: 8.2 },
];

const HSK = { f: 'url(#hsk)', o: '#a5714f', c: 'rgba(160,100,70,.45)', d: '#e9b48d' };

const hcap = (x1, y1, x2, y2, w, fill) => {
  const a = Math.atan2(y2 - y1, x2 - x1),
    nx = (-Math.sin(a) * w) / 2,
    ny = (Math.cos(a) * w) / 2,
    L = Math.hypot(x2 - x1, y2 - y1);
  return `<path d="M${(x1 + nx).toFixed(1)} ${(y1 + ny).toFixed(1)} L${(x2 + nx).toFixed(1)} ${(y2 + ny).toFixed(1)} A${w / 2} ${w / 2} 0 0 0 ${(x2 - nx).toFixed(1)} ${(y2 - ny).toFixed(1)} L${(x1 - nx).toFixed(1)} ${(y1 - ny).toFixed(1)} Z" fill="${fill || HSK.f}" stroke="${HSK.o}" stroke-width="1.6" stroke-linejoin="round"/>`;
};

const hcrease = (x, y, a, w) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return `<path d="M${(x - c * w * 0.3).toFixed(1)} ${(y - s * w * 0.3).toFixed(1)} L${(x + c * w * 0.3).toFixed(1)} ${(y + s * w * 0.3).toFixed(1)}" stroke="${HSK.c}" stroke-width="1.1" stroke-linecap="round"/>`;
};

function hFinger(i, st, o) {
  const F = HF[i];
  let a = 0;
  if (st === 'v') a = ([-14, -5, 5, 14][i] * Math.PI) / 180;
  if (st === 'w') a = ([-16, 0, 16, 0][i] * Math.PI) / 180;
  if (st === 'u' || st === 'v' || st === 'w') {
    const tx = F.x + Math.sin(a) * F.l,
      ty = F.y - Math.cos(a) * F.l;
    let g = hcap(F.x, F.y + 6, tx, ty, F.w);
    [0.38, 0.68].forEach(k => {
      g += hcrease(F.x + Math.sin(a) * F.l * k, F.y - Math.cos(a) * F.l * k, a, F.w);
    });
    return g;
  }
  if (st === 'b') {
    /* bent down at the middle joint: we see the back of the bent finger */ const by = F.y - F.l * 0.42;
    return (
      hcap(F.x, F.y + 6, F.x, by, F.w) +
      `<ellipse cx="${F.x}" cy="${(by + 2).toFixed(1)}" rx="${(F.w / 2 + 0.6).toFixed(1)}" ry="${(F.w * 0.62).toFixed(1)}" fill="${HSK.d}" stroke="${HSK.o}" stroke-width="1.4"/>`
    );
  }
  if (st === 'x') {
    /* hooked like the letter X */ const by = F.y - F.l * 0.55;
    return hcap(F.x, F.y + 6, F.x - 1, by, F.w) + hcap(F.x - 1, by, F.x + 5, by + 8, F.w * 0.9);
  }
  if (st === 'o') {
    /* curves round to meet the thumb */ const t = o.touch || [-6, -30];
    return `<path d="M${F.x - F.w / 2} ${F.y + 4} Q${F.x - 6} ${F.y - F.l * 0.75} ${t[0] - 1} ${t[1] - 4} L${t[0] + 4} ${t[1] + 1} Q${F.x + 3} ${F.y - F.l * 0.55} ${F.x + F.w / 2} ${F.y + 4} Z" fill="${HSK.f}" stroke="${HSK.o}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  /* curled into the palm: knuckle bump on top, folded finger across the palm */
  return (
    `<rect x="${(F.x - F.w / 2).toFixed(1)}" y="${(F.y - 8).toFixed(1)}" width="${F.w}" height="${i === 3 ? 20 : 24}" rx="${(F.w / 2).toFixed(1)}" fill="${HSK.d}" stroke="${HSK.o}" stroke-width="1.5"/>` +
    hcrease(F.x, F.y + 4, 0, F.w)
  );
}

function hThumb(st, o) {
  const bx = -15,
    by = -12;
  switch (st) {
    case 'side':
      return hcap(bx, by, -19, -38, 10.5);
    case 'out':
      return hcap(bx, by, -36, -30, 10.5) + hcrease(-26, -22, Math.atan2(-18, -21) + Math.PI / 2, 10);
    case 'up':
      return hcap(bx, by, -24, -48, 10.5) + hcrease(-20, -31, Math.PI / 2.2, 10);
    case 'across':
      return hcap(bx, by, 3, -24, 10);
    case 'front':
      return hcap(bx, by, 9, -37, 10.5);
    case 'between':
      return hcap(bx, by, -8, -46, 9.5);
    case 'touch': {
      const t = o.touch || [-6, -30];
      return hcap(bx, by, t[0] - 2, t[1] + 2, 10);
    }
    case 'pinky':
      return hcap(bx, by, 10, -30, 9.5);
    default:
      return hcap(bx, by, -12, -26, 10);
  }
}

const HPALM =
  '<path d="M-15 2 Q-20 -14 -18.5 -36 Q-17 -46 -8 -46 L12 -44 Q19 -43 18.6 -33 Q18 -12 14 2 Z" fill="url(#hsk)" stroke="#a5714f" stroke-width="1.8" stroke-linejoin="round"/><path d="M-11 -18 Q0 -12 12 -22 M-9 -27 Q3 -24 13 -30" fill="none" stroke="rgba(160,100,70,.35)" stroke-width="1.2" stroke-linecap="round"/><rect x="-14" y="0" width="28" height="18" rx="6" fill="url(#hsk)" stroke="#a5714f" stroke-width="1.6"/><rect x="-16" y="12" width="32" height="14" rx="5" fill="var(--brand,#2f8a5b)"/>';

/* spec: [index,middle,ring,pinky] each u (up) v (up, spread) w (W spread) b (bent) x (hook) o (round to thumb) c (curled), thumb, and extras */
const HSP = {
  A: { f: 'cccc', t: 'side' },
  B: { f: 'uuuu', t: 'across' },
  C: { sp: 'C' },
  D: { f: 'uccc', t: 'touch', touch: [-2, -38] },
  E: { f: 'bbbb', t: 'across' },
  F: { f: 'cuuu', t: 'touch', touch: [-12, -46], fv: 'v' },
  G: { f: 'uccc', t: 'up', rot: -80 },
  H: { f: 'uucc', t: 'across', rot: -80 },
  I: { f: 'cccu', t: 'front' },
  J: { f: 'cccu', t: 'front', mv: 'J' },
  K: { f: 'vvcc', t: 'between' },
  L: { f: 'uccc', t: 'out' },
  M: { f: 'bbbc', t: 'tuck' },
  N: { f: 'bbcc', t: 'tuck' },
  O: { sp: 'O' },
  P: { f: 'vvcc', t: 'between', rot: 150 },
  Q: { f: 'uccc', t: 'up', rot: 160 },
  R: { f: 'Rcc', t: 'across' },
  S: { f: 'cccc', t: 'front' },
  T: { f: 'cccc', t: 'between', tt: 1 },
  U: { f: 'uucc', t: 'across' },
  V: { f: 'vvcc', t: 'across' },
  W: { f: 'www c', t: 'across' },
  X: { f: 'xccc', t: 'front' },
  Y: { f: 'cccu', t: 'out', fy: 1 },
  Z: { f: 'uccc', t: 'across', mv: 'Z' },
};

export function handG(spec) {
  let f = (spec.f || '').replace(/\s/g, ''),
    g = '';
  if (spec.sp === 'C')
    return `<path d="M14 6 Q-26 -6 -20 -40 Q-14 -72 18 -70 L20 -60 Q-4 -60 -8 -40 Q-10 -18 16 -12 Z" fill="url(#hsk)" stroke="#a5714f" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 4 Q2 -2 10 -10" fill="none" stroke="#a5714f" stroke-width="1.4"/><path d="M-12 -30 Q-10 -48 4 -56" fill="none" stroke="rgba(160,100,70,.35)" stroke-width="1.2"/><rect x="-2" y="2" width="26" height="16" rx="5" fill="url(#hsk)" stroke="#a5714f" stroke-width="1.6"/><rect x="-4" y="12" width="30" height="14" rx="5" fill="var(--brand,#2f8a5b)"/>`;
  if (spec.sp === 'O')
    return `<path d="M12 6 Q-24 0 -20 -36 Q-14 -66 10 -62 Q30 -56 22 -30 Q16 -12 2 -22 Q-6 -30 6 -44 Q12 -50 10 -40" fill="url(#hsk)" stroke="#a5714f" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="4" cy="-36" rx="9" ry="12" fill="#fff6ec" stroke="#a5714f" stroke-width="1.4"/><rect x="-6" y="2" width="26" height="16" rx="5" fill="url(#hsk)" stroke="#a5714f" stroke-width="1.6"/><rect x="-8" y="12" width="30" height="14" rx="5" fill="var(--brand,#2f8a5b)"/>`;
  const st = i => f[i] || 'c',
    o = { touch: spec.touch };
  g += HPALM;
  /* curled fingers sit behind an up thumb; the thumb lies over curled fingers for S, T, I, X */
  const thumbOver = ['across', 'front', 'tuck', 'between', 'pinky'].includes(spec.t);
  if (!thumbOver) g += hThumb(spec.t, o);
  if (f.startsWith('R')) {
    g +=
      hFinger(0, 'u', o) +
      `<g transform="rotate(-12 -4 -43) translate(-5 0)">${hFinger(1, 'u', o)}</g>` +
      hFinger(2, 'c', o) +
      hFinger(3, 'c', o);
  } else for (let i = 0; i < 4; i++) g += hFinger(i, spec.fv && st(i) === 'u' ? 'v' : spec.fy && i === 3 ? 'v' : st(i), o);
  if (thumbOver) g += spec.tt ? `<g>${hThumb('between', o)}</g>` : hThumb(spec.t, o);
  if (spec.mv === 'J')
    g += `<path class="hmv" d="M16 -76 Q24 -40 10 -24 Q0 -16 -6 -28" fill="none" stroke="#ff6b6b" stroke-width="2.6" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M-10 -24 L-6 -30 L-2 -24" fill="none" stroke="#ff6b6b" stroke-width="2.6" stroke-linecap="round"/>`;
  if (spec.mv === 'Z')
    g += `<path class="hmv" d="M-22 -96 H10 L-22 -70 H12" fill="none" stroke="#ff6b6b" stroke-width="2.6" stroke-dasharray="4 4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 -74 L14 -70 L8 -66" fill="none" stroke="#ff6b6b" stroke-width="2.6" stroke-linecap="round"/>`;
  return spec.rot ? `<g transform="rotate(${spec.rot} 0 -30)">${g}</g>` : g;
}

export const HDEFS =
  '<defs><radialGradient id="hsk" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#ffe3c8"/><stop offset=".7" stop-color="#f6cfa8"/><stop offset="1" stop-color="#ecb98f"/></radialGradient></defs>';

/* numbers: 1 to 5 on one hand, 6 to 10 as a full hand plus the rest on the other hand */
const HN = {
  0: { sp: 'O' },
  1: { f: 'uccc', t: 'across' },
  2: { f: 'vvcc', t: 'across' },
  3: { f: 'vvvc', t: 'across' },
  4: { f: 'uuuu', t: 'across', fv: 'v' },
  5: { f: 'vvvv', t: 'out' },
};

function handArt(spec, size, mirror) {
  const vb = spec.mv ? '-50 -112 100 145' : '-50 -100 100 130';
  return `<svg class="hand" viewBox="${vb}" width="${size}" height="${Math.round(size * 1.3)}" aria-hidden="true">${HDEFS}<g${mirror ? ' transform="scale(-1 1)"' : ''}>${handG(spec)}</g></svg>`;
}

export function letterHand(ch, size) {
  return HSP[ch] ? handArt(HSP[ch], size) : '';
}

export function numberHands(n, size) {
  if (n <= 5) return handArt(HN[n], size);
  return `<span class="hpair">${handArt(HN[5], size * 0.8, true)}${handArt(HN[n - 5], size * 0.8)}</span>`;
}

import { pipSVG } from './mascots.js';

/* ================= hand-drawn icons (ink outline, flat colours, slightly wobbly on purpose) ================= */
const INK = '#3b2c22';

const ICONS = {
  coin: '<ellipse cx="24.4" cy="24.6" rx="16.8" ry="16.2" fill="#ffd15c"/><ellipse cx="24" cy="24.2" rx="11.6" ry="11.1" fill="#ffe28a" stroke-width="2"/><path d="M24.2 16.6 26.2 21.4 31.2 21.8 27.4 25 28.6 29.8 24.2 27.2 19.8 29.8 21 25 17.2 21.8 22.2 21.4Z" fill="#ffc23c" stroke-width="1.8"/><path d="M13.6 17.2c1.6-3 4.2-4.8 6.6-5.4" stroke="#fff" stroke-width="2.2"/>',
  gem: '<path d="M14.6 9.8 33.8 9.4 42.2 19.4 24.2 40.6 5.6 19.8Z" fill="#8fe0ff"/><path d="M5.8 19.8 42 19.4M14.6 9.8 19.6 19.6 24.2 40.4 28.8 19.4 33.6 9.6M19.6 19.6 24.2 10.2 28.8 19.4" stroke-width="2"/><path d="M11.2 16.4 14.4 12.6" stroke="#fff" stroke-width="2.4"/>',
  star: '<path d="M24.4 5.6 29.6 17 41.8 18.4 32.6 26.8 35.2 39.2 24 32.8 13 39.4 15.6 27 6.2 18.6 18.6 16.8Z" fill="#ffd15c"/><path d="M17.2 21.4 20.6 20.6 22 17.4" stroke="#fff" stroke-width="2.2"/>',
  scroll:
    '<path d="M12.4 9.6h21.8c3.2 0 4.4 3 4.2 5.6l-.6 22.6c-.2 2.8-2.4 4-4.6 4H14.6" fill="#ffe9b8"/><path d="M12.6 9.6c-2.8 0-4.6 2.2-4.4 4.6.2 2.6 2.2 3.8 4.6 3.6M14.4 41.8c-2.8 0-4.6-2-4.4-4.4.2-2.4 2.2-3.4 4.2-3.4l2 .1" fill="#f6d48a"/><path d="M17.6 18h13.4M17.8 24.4h12.6M17.6 30.6h8.6" stroke-width="2.2"/>',
  book: '<path d="M9.4 8.6h26.4c2 0 3.2 1.2 3.2 3.2v27.6c0 1.6-1 2.6-2.6 2.6H11.6c-1.4 0-2.4-1-2.4-2.4Z" fill="#ff8a76"/><path d="M13.8 8.8v33.4" stroke-width="2.2"/><path d="M26.2 15.2 28.2 19.6 32.8 20.2 29.4 23.4 30.4 28 26.2 25.6 22.2 27.8 23 23.2 19.8 20 24.4 19.4Z" fill="#ffd15c" stroke-width="2"/>',
  bag: '<path d="M14.6 16.4c.4-6 3.8-9.6 9.4-9.6s9.2 3.4 9.4 9.6" stroke-width="2.6"/><path d="M9.6 19.6c0-2.6 1.8-4.2 4.4-4.2h20.2c2.6 0 4.2 1.6 4.2 4.2l-.6 18.8c0 2.4-1.6 3.8-4 3.8H14c-2.4 0-4-1.4-4-3.8Z" fill="#8fd6a9"/><path d="M16.4 27.4h15.4v8.8c0 1.2-.8 1.8-1.8 1.8H18.2c-1 0-1.8-.6-1.8-1.8Z" fill="#c9f0d6" stroke-width="2.2"/><path d="M22 27.6v3.4h4v-3.4" stroke-width="2"/>',
  map: '<path d="M6.8 12.2 17 8.4 31 12.6 41.6 8.8 41 36.4 30.8 40 17 35.8 7.2 39.6Z" fill="#fff1c8"/><path d="M17 8.6 17.2 35.6M30.9 12.6 30.8 39.8" stroke-width="2"/><path d="M11.4 30.2c3-1 4.2-4.2 7.6-4.6s4.4 2.6 7.8 1.2" stroke="#ff8a76" stroke-width="2.4" stroke-dasharray="2.6 3.2"/><path d="M33 19.4l4 4M37.2 19.2l-4.2 4.4" stroke="#ff6a5a" stroke-width="2.6"/>',
  gear: '<path d="M21.4 5.8h5.4l1 5 3.6 1.6 4.4-2.8 3.8 3.8-2.8 4.4 1.6 3.8 5 .8v5.4l-5 1-1.6 3.6 2.8 4.4-3.8 3.8-4.4-2.8-3.6 1.6-1 5h-5.4l-1-5-3.6-1.6-4.4 2.8-3.8-3.8 2.8-4.4-1.6-3.6-5-1v-5.4l5-.8 1.6-3.8-2.8-4.4 3.8-3.8 4.4 2.8 3.6-1.6Z" fill="#c8d6df"/><circle cx="24.2" cy="24" r="6.4" fill="#fff8ea"/>',
  sun: '<circle cx="24" cy="24.4" r="9.8" fill="#ffd15c"/><path d="M24 5.4v5M24.2 38.4v5M5.6 24.2h5M38 24.4h5M10.8 11l3.6 3.4M33.8 34.2l3.4 3.4M37.4 10.8l-3.6 3.6M14 34.4l-3.4 3.4" stroke-width="2.8"/><path d="M19.4 20.4c1-1.6 2.4-2.4 4-2.6" stroke="#fff" stroke-width="2.2"/>',
  moon: '<path d="M29.2 7.2c-9.2 1-15.6 9-14.6 18.2s9.4 15.4 18.6 13.8c3.4-.6 6.2-2.2 8.4-4.4-9.6 1.6-17.4-5.2-17.2-14.4.2-5.4 2-9.8 4.8-13.2Z" fill="#ffe69a"/><path d="M38.6 11.6l.8 2.4 2.4.6-2.2 1.2-.6 2.4-1.2-2.2-2.4-.4 2-1.4Z" fill="#fff8ea" stroke-width="1.6"/>',
  sunrise:
    '<path d="M12.6 30.2c.2-6.6 5.2-11.6 11.6-11.6s11.4 5 11.6 11.6" fill="#ffb98a"/><path d="M5.4 30.6h37.4M10.4 36.6h27.4" stroke-width="2.6"/><path d="M24.2 6.8v5.2M11.2 13.2l3.4 3.4M37.2 13l-3.4 3.6" stroke-width="2.6"/><path d="M20.2 11.6l4-4.6 4 4.6" stroke-width="2.4"/>',
  sunset:
    '<path d="M12.4 30.4c.2-6.6 5.2-11.6 11.6-11.6s11.6 5 11.8 11.6" fill="#ff9a6a"/><path d="M5.4 30.6h37.4M10.4 36.6h27.4" stroke-width="2.6"/><path d="M24.2 6.8v5.2M11.2 13.2l3.4 3.4M37.2 13l-3.4 3.6" stroke-width="2.6"/><path d="M20.2 8.4l4 4.6 4-4.6" stroke-width="2.4"/>',
  clock:
    '<circle cx="24.2" cy="24.4" r="16.6" fill="#fff8ea"/><path d="M24.2 13.6v11.2l7.4 4.2" stroke-width="2.8"/><circle cx="24.2" cy="24.6" r="1.4" fill="' +
    INK +
    '"/>',
  bubble:
    '<circle cx="24.4" cy="24.2" r="15.8" fill="#cdeeff"/><path d="M15.2 20.6c1.2-3.6 4-6 7.4-6.6" stroke="#fff" stroke-width="3"/><circle cx="36.4" cy="9.4" r="3.6" fill="#cdeeff" stroke-width="2"/><circle cx="9.4" cy="38.2" r="2.6" fill="#cdeeff" stroke-width="2"/>',
  car: '<path d="M6.4 30.6c-.2-3.4 1.6-5.6 4.8-6.2l4.8-7.4c1-1.6 2.4-2.2 4.2-2.2h9c1.8 0 3 .8 3.8 2.4l3.4 6.6c3.6.6 5.6 2.6 5.6 6v2.6c0 1.4-.8 2-2 2H8.4c-1.2 0-2-.6-2-2Z" fill="#ff7a6a"/><path d="M15.6 24.6l3.4-5.6c.4-.6 1-.8 1.6-.8h3.6v6.4ZM27.2 18.2h2.8c.6 0 1 .2 1.4.8l2.6 5.6h-6.8Z" fill="#cdeeff" stroke-width="2.2"/><circle cx="14.4" cy="34.8" r="4.6" fill="#5b4a40"/><circle cx="33.6" cy="34.8" r="4.6" fill="#5b4a40"/><circle cx="14.4" cy="34.8" r="1.4" fill="#fff8ea" stroke="none"/><circle cx="33.6" cy="34.8" r="1.4" fill="#fff8ea" stroke="none"/>',
  boat: '<path d="M5.6 25.4h36.8c-1.2 7.6-6.8 12.4-14.6 12.4h-7.8c-7.6 0-13-4.6-14.4-12.4Z" fill="#d79a5e"/><path d="M8.6 30.6h31" stroke-width="2"/><path d="M30.4 8.6 18.4 34.6" stroke-width="2.8"/><path d="M16.2 33.2c-2.4.2-3.6 2.2-3 4.2l4.4 1.6c1.6-1 1.8-3.4.6-5Z" fill="#ffd15c" stroke-width="2.2"/><path d="M3.6 42.4c3.2-2.2 6.4 2 9.8-.2s6.4 1.8 9.8-.2 6.6 2 9.8 0 6.4 1.8 9.8 0" stroke="#5fb4e6" stroke-width="2.4"/>',
  walk: '<path d="M14.2 14.6c-1.8 4-2.2 8.8-.6 13 .8 2 3.4 2.6 5 1.2 2-1.8 2.2-5.2 2-8.6-.2-3.2-1.2-6.2-3.2-7.4-1.2-.6-2.6.4-3.2 1.8Z" fill="#8fd0f0"/><path d="M28.8 20.2c-1.6 4-1.8 8.8-.2 13 .8 2 3.4 2.4 5 1 2-1.8 2.2-5.4 1.8-8.6-.4-3.2-1.4-6.2-3.4-7.2-1.2-.6-2.6.4-3.2 1.8Z" fill="#8fd0f0"/><path d="M14.2 34c.2 1.6 1.4 2.8 3 2.6M28.8 39.6c.4 1.6 1.6 2.6 3.2 2.4" stroke-width="2.6"/>',
  up: '<path d="M24.2 7.4 37.8 22.6h-8.2v17.2H18.8V22.8h-8.4Z" fill="#ffd15c"/>',
  dive: '<path d="M24 8v18.8" stroke-width="3.4"/><path d="M15.4 20.4 24 29.6l8.6-9.2" stroke-width="3.4"/><path d="M5 36.6c3.6-2.4 7 2.2 10.6-.2s7 2.2 10.6 0 7 2.2 10.6 0 4.6 0 6-.6" stroke="#5fb4e6" stroke-width="2.8"/>',
  note: '<path d="M19.4 33.8V10.6l18.2-3.4v22.4" stroke-width="2.8"/><ellipse cx="14.8" cy="34.4" rx="5.4" ry="4.4" fill="#c3a6ff"/><ellipse cx="33" cy="30.2" rx="5.4" ry="4.4" fill="#c3a6ff"/><path d="M19.6 15.8 37.4 12.4" stroke-width="2.8"/>',
  play: '<path d="M15.6 9.6c0-1.8 1.8-2.6 3.2-1.8L38 20.8c1.4.8 1.4 2.8 0 3.6L18.8 37.6c-1.4.8-3.2 0-3.2-1.8Z" fill="#fff8ea"/>',
  feet: '<path d="M12.4 12.8c-1.4 3.2-1.6 7 0 10 .8 1.4 2.8 1.6 3.8.4 1.4-1.6 1.4-4.6 1-7.2-.4-2.2-1.4-4.2-3-4.4-.8 0-1.4.4-1.8 1.2Z" fill="#fff8ea"/><path d="M27.2 23.4c-1.4 3.2-1.6 7-.2 10 .8 1.4 2.8 1.6 3.8.4 1.4-1.6 1.6-4.6 1-7.2-.4-2.2-1.4-4-3-4.4-.8 0-1.2.4-1.6 1.2Z" fill="#fff8ea"/><path d="M12 27.4c.2 1.4 1.4 2.2 2.8 2M26.8 38.2c.2 1.4 1.4 2.2 2.8 2" stroke-width="2.6"/>',
  hand: '<path d="M15.8 26.4V13.2c0-1.4 1-2.4 2.2-2.4s2.2 1 2.2 2.4v9.4-12.8c0-1.4 1-2.4 2.2-2.4s2.2 1 2.2 2.4v12.6V11.2c0-1.4 1-2.4 2.2-2.4s2.2 1 2.2 2.4v12.2-8.6c0-1.4 1-2.4 2.2-2.4s2.2 1 2.2 2.4v14.6c0 7.2-4.4 12.4-10.6 12.4-4.6 0-7.4-2.4-9.6-6.6l-3.6-7c-.6-1.2-.2-2.6 1-3.2s2.4-.2 3.2.8Z" fill="#ffd9b8"/>',
  x: '<path d="M14.4 14.2 33.8 33.8M33.6 14.4 14.2 33.6" stroke-width="3.6"/>',
  speaker:
    '<path d="M8.6 19.2h6.8l9.4-8.4v26.6l-9.4-8.2H8.6Z" fill="#ffd15c"/><path d="M30.6 18.2c2.6 3.4 2.6 8.2 0 11.6M35.6 13.6c5 6 5 14.8 0 20.8" stroke-width="2.8"/>',
  lock: '<path d="M16 21.4v-5.2c0-4.8 3.4-8.4 8.2-8.4s8 3.6 8 8.4v5.2" stroke-width="3"/><path d="M11.4 23.4c0-1.6 1.2-2.6 2.8-2.6h19.8c1.6 0 2.6 1 2.6 2.6v14.4c0 1.6-1 2.6-2.6 2.6H14.2c-1.6 0-2.8-1-2.8-2.6Z" fill="#ffd15c"/><path d="M24 28.4v5" stroke-width="3"/>',
  check: '<path d="M9.8 25.4 19.4 34.6 38.6 13.6" stroke="#2f9a5e" stroke-width="5"/>',
  gift: '<path d="M9.4 20.4h29.4v19c0 1.4-1 2.2-2.2 2.2H11.6c-1.2 0-2.2-.8-2.2-2.2Z" fill="#ff8fb8"/><path d="M7.2 14.6h33.8v6.2H7.2Z" fill="#ffb3cf"/><path d="M24.2 14.8v26.8" stroke-width="2.6"/><path d="M24 14.2c-3.4-6.2-10.4-6.8-10.6-2.6-.2 3 4.6 3.2 10.6 2.6ZM24.4 14.2c3.4-6.2 10.4-6.8 10.6-2.6.2 3-4.6 3.2-10.6 2.6Z" fill="#ffd15c" stroke-width="2.2"/>',
  heart:
    '<path d="M24.2 39.6C14.6 33 7 26.4 7.6 18.4c.4-5.6 5.6-9 10.6-7.2 2.6 1 4.6 3 6 5.4 1.4-2.4 3.4-4.4 6-5.4 5-1.8 10.2 1.6 10.6 7.2.6 8-7 14.6-16.6 21.2Z" fill="#ff7a9a"/><path d="M13 17c.6-1.8 2-2.8 3.8-3" stroke="#fff" stroke-width="2.4"/>',
  house:
    '<path d="M11.4 22.4v16.6c0 1.2.8 2 2 2h21.4c1.2 0 2-.8 2-2V22.4" fill="#ffe7c2"/><path d="M5.6 24.2 24.2 7.8 42.6 24" fill="#ff8a76" stroke-width="2.8"/><path d="M20.2 41V31.4c0-1.2.8-2 2-2h4.2c1.2 0 2 .8 2 2V41" fill="#c48a52" stroke-width="2.2"/>',
  trophy:
    '<path d="M15.4 8.4h17.4v8.4c0 5.6-3.6 9.8-8.8 9.8s-8.6-4.2-8.6-9.8Z" fill="#ffd15c"/><path d="M15.4 11.6H9.6c0 5 2.4 8 6.6 8.4M32.8 11.6h5.8c0 5-2.4 8-6.6 8.4" stroke-width="2.6"/><path d="M24.2 26.6v6.4M16.8 39.6c0-3.6 3-6.6 7.4-6.6s7.4 3 7.4 6.6Z" fill="#ffd15c" stroke-width="2.6"/>',
  chest:
    '<path d="M7.6 21h33v16.4c0 1.4-1 2.4-2.4 2.4H10c-1.4 0-2.4-1-2.4-2.4Z" fill="#c48a52"/><path d="M7.6 21c0-6.8 4.6-11.4 11-11.4h11c6.4 0 11 4.6 11 11.4Z" fill="#d79a5e"/><path d="M7.6 24.6h33" stroke="#ffd15c" stroke-width="4"/><path d="M7.6 24.6h33" stroke-width="1.2"/><path d="M21 21.8h6.4v8c0 .8-.6 1.4-1.4 1.4h-3.6c-.8 0-1.4-.6-1.4-1.4Z" fill="#ffd15c" stroke-width="2.2"/>',
  pearl:
    '<path d="M6.4 30.6c3.4 6.4 9.8 9.8 17.8 9.8s14.2-3.4 17.6-9.8Z" fill="#f2c9e0"/><path d="M6.4 30.6c1-9 8-15.2 17.8-15.2s16.6 6.2 17.6 15.2" fill="#f7dceb"/><path d="M12.6 29.8 15 20.6M24.2 30V16M35.8 29.8l-2.4-9.2" stroke-width="2"/><circle cx="24.2" cy="31.6" r="5.6" fill="#ffffff"/>',
  sparkle:
    '<path d="M24.2 5.6c1.4 9 3.6 11.4 13.2 13.2-9.6 1.8-11.8 4.2-13.2 13.4-1.4-9.2-3.6-11.6-13.2-13.4 9.6-1.8 11.8-4.2 13.2-13.2Z" fill="#ffd15c"/><path d="M36.4 30.4c.6 3.6 1.6 4.6 5.2 5.2-3.6.6-4.6 1.6-5.2 5.2-.6-3.6-1.6-4.6-5.2-5.2 3.6-.6 4.6-1.6 5.2-5.2Z" fill="#ffd15c" stroke-width="2"/>',
  flag: '<path d="M12.6 41.6V7.4" stroke-width="3"/><path d="M13 8.6c6.2-2.8 10.8 2.8 17.2 0s6.8.4 6.8.4l-.2 14.6s-2.2-1.6-6.6.2c-6.4 2.6-11-2.8-17.2 0Z" fill="#ff8a76"/>',
  timer:
    '<circle cx="24.2" cy="27" r="14.2" fill="#fff8ea"/><path d="M20.4 6.6h7.6M24.2 6.8v5.8M24.2 18.4v8.8l5.6 3.4M35.6 13.6l2.6-2.6" stroke-width="2.8"/>',
  wave: '<path d="M4.4 20.2c3.8-3 7.6 3 11.4 0s7.6 3 11.4 0 7.6 3 11.4 0 4.6-.6 5.6-.6M4.4 30.6c3.8-3 7.6 3 11.4 0s7.6 3 11.4 0 7.6 3 11.4 0 4.6-.6 5.6-.6" stroke="#5fb4e6" stroke-width="3.2"/>',
  mushroom:
    '<path d="M6.4 24.6C6.4 14.8 14.2 8 24.2 8s17.8 6.8 17.8 16.6c0 1.6-1.2 2.6-2.8 2.6H9.2c-1.6 0-2.8-1-2.8-2.6Z" fill="#ff7a6a"/><path d="M17.6 27.4v9c0 2.6 2.6 4.4 6.6 4.4s6.6-1.8 6.6-4.4v-9" fill="#fff1dc"/><circle cx="16" cy="18" r="2.6" fill="#fff8ea" stroke-width="1.8"/><circle cx="29.6" cy="15" r="3.2" fill="#fff8ea" stroke-width="1.8"/>',
  target:
    '<circle cx="24.2" cy="24.2" r="16.4" fill="#ff8a76"/><circle cx="24.2" cy="24.2" r="10.4" fill="#fff8ea"/><circle cx="24.2" cy="24.2" r="4.4" fill="#ff8a76"/>',
  leaf: '<path d="M9.4 38.6C7.4 22 18.4 9.4 39.4 8.6c1.4 20.6-11 32-28 30.4Z" fill="#8fd6a9"/><path d="M10.6 37.2 30.2 18.6" stroke-width="2.4"/>',
  rainbow:
    '<path d="M5.4 35.4c0-10.4 8.4-18.8 18.8-18.8S43 25 43 35.4" stroke="#ff7a6a" stroke-width="4.4"/><path d="M11.6 35.4c0-7 5.6-12.6 12.6-12.6s12.6 5.6 12.6 12.6" stroke="#ffd15c" stroke-width="4.4"/><path d="M17.8 35.4c0-3.6 2.8-6.4 6.4-6.4s6.4 2.8 6.4 6.4" stroke="#8fd0f0" stroke-width="4.4"/>',
  open: '<path d="M6.4 12.2c6.4-1.6 12.6-.4 17.8 3.4v26c-5.2-3.6-11.4-4.8-17.8-3.2Z" fill="#fff8ea"/><path d="M42 12.2c-6.4-1.6-12.6-.4-17.8 3.4v26c5.2-3.6 11.4-4.8 17.8-3.2Z" fill="#cdeeff"/><path d="M11 19.6c3-.4 6 .2 8.8 1.8M11 25.8c3-.4 6 .2 8.8 1.8" stroke-width="2"/>',
  ribbon:
    '<path d="M16.6 26.6 11 42l6.4-2.4 3.6 5.4 4-14.2M31.8 26.6 37.4 42 31 39.6l-3.6 5.4-4-14.2" fill="#8fd0f0" stroke-width="2.4"/><circle cx="24.2" cy="19.6" r="12.6" fill="#ffd15c"/><circle cx="24.2" cy="19.6" r="7.4" fill="#ffe28a" stroke-width="2"/>',
  wand: '<path d="M9.4 38.6 30.6 17.4" stroke-width="3.6"/><path d="M33 6.4l1.6 4.6 4.8.2-3.8 3 1.4 4.6-4-2.6-4 2.6 1.4-4.6-3.8-3 4.8-.2Z" fill="#ffd15c" stroke-width="2.2"/>',
  arrow: '<path d="M7.6 24.8c8.6-.8 18.2-.6 28.8-.2" stroke-width="3.4"/><path d="M28 15.6l9.2 8.8-9.4 9" stroke-width="3.4"/>',
  hat: '<path d="M14.6 11.4c0-1.4 1-2.2 2.4-2.2h14.2c1.4 0 2.4.8 2.4 2.2v20.2H14.6Z" fill="#7a6aa8"/><path d="M14.8 24.8h18.6v6.2H14.8Z" fill="#ff8a76" stroke-width="2.2"/><path d="M5.6 34.6c0-2.2 8.2-3.6 18.6-3.6s18.4 1.4 18.4 3.6-8.2 4.6-18.4 4.6S5.6 36.8 5.6 34.6Z" fill="#7a6aa8"/><path d="M18.4 13.6v7.4" stroke="#fff" stroke-width="2.2" opacity=".7"/>',
  butterfly:
    '<path d="M23.4 22.6C19.6 12 8.6 6.6 6.2 11.4c-2 4 2.2 10.4 9.6 12.2-6 1.4-8.6 6.8-5.8 9.8 3 3.2 9.8.2 13.4-8.6Z" fill="#ffb3cf"/><path d="M25 22.6C28.8 12 39.8 6.6 42.2 11.4c2 4-2.2 10.4-9.6 12.2 6 1.4 8.6 6.8 5.8 9.8-3 3.2-9.8.2-13.4-8.6Z" fill="#8fd0f0"/><path d="M24.2 15.8v21.6" stroke-width="3.4"/><path d="M23.8 15.4c-1-3.4-3-5.6-5.4-6.4M24.6 15.4c1-3.4 3-5.6 5.4-6.4" stroke-width="2"/>',
  flower:
    '<path d="M24.2 26.4v15.4" stroke-width="3"/><path d="M24.2 36.2c-4.6-.2-8.4-3-9.6-7.4 4.8 0 8.6 2.6 9.6 7.4ZM24.4 33.6c4.4-.2 8-2.8 9.2-7-4.6 0-8.2 2.4-9.2 7Z" fill="#8fd6a9" stroke-width="2.2"/><path d="M14.6 9.6c2.6 1.6 4.6 3.4 5.8 5.6 1-3.6 2.2-6.2 3.8-8.6 1.6 2.4 2.8 5 3.8 8.6 1.2-2.2 3.2-4 5.8-5.6.8 8.4-2.2 16.6-9.6 16.6s-10.4-8.2-9.6-16.6Z" fill="#ff8fb8"/>',
  mask: '<path d="M5.8 19.4c0-3 2.2-5 5.2-5h21.4c3 0 5 2 5 5v6.6c0 3.6-2.6 6-6 6-3.2 0-5-1.6-6.4-4.4-.8-1.4-1.6-2-3.4-2s-2.6.6-3.4 2c-1.4 2.8-3.2 4.4-6.4 4.4-3.6 0-6-2.4-6-6Z" fill="#8fd0f0"/><path d="M41.6 9.8v26.4c0 2.8-1.6 4.4-4.2 4.4h-6.2" stroke-width="3.2"/><path d="M10.6 20.4c1-1.4 2.4-2 4-2" stroke="#fff" stroke-width="2.2"/>',
  bunny:
    '<path d="M17.4 18.6C14.6 12.4 14 6.2 16.8 4.8s6.2 4.2 6.8 11.4M31 18.6c2.8-6.2 3.4-12.4.6-13.8s-6.2 4.2-6.8 11.4" fill="#8fd6a9"/><circle cx="24.2" cy="28.6" r="13.6" fill="#8fd6a9"/><circle cx="19.4" cy="27.6" r="2" fill="' +
    INK +
    '" stroke="none"/><circle cx="29" cy="27.6" r="2" fill="' +
    INK +
    '" stroke="none"/><path d="M21.4 33c1.8 1.6 4.2 1.6 6 0" stroke-width="2.2"/><circle cx="15.6" cy="32" r="2.4" fill="#ff9fb0" stroke="none"/><circle cx="32.8" cy="32" r="2.4" fill="#ff9fb0" stroke="none"/>',
  talk: '<path d="M7.6 12.4c0-2.2 1.6-3.8 3.8-3.8h25.2c2.2 0 3.8 1.6 3.8 3.8v14.4c0 2.2-1.6 3.8-3.8 3.8H22.2l-7.8 7.4v-7.4h-3c-2.2 0-3.8-1.6-3.8-3.8Z" fill="#fff8ea"/><path d="M15 17.4h18M15 23h11.4" stroke-width="2.4"/>',
  picture:
    '<path d="M7.4 11.6c0-1.6 1.2-2.8 2.8-2.8h27.6c1.6 0 2.8 1.2 2.8 2.8v24.8c0 1.6-1.2 2.8-2.8 2.8H10.2c-1.6 0-2.8-1.2-2.8-2.8Z" fill="#cdeeff"/><path d="M8 34.6l9.4-11.2 7.6 8 4.8-5 10.2 9.4" stroke-width="2.6"/><circle cx="31.4" cy="17.4" r="3.6" fill="#ffd15c" stroke-width="2"/>',
  redo: '<path d="M37 18.4A14.2 14.2 0 1 0 38.4 28.6" stroke-width="3.2"/><path d="M38.8 8.8l-1.4 9.8-9.6-2" stroke-width="3.2"/>',
  egg: '<path d="M24.2 6.6c-7.4 0-13.2 11-13.2 19.6 0 8.4 5.8 15.2 13.2 15.2s13.2-6.8 13.2-15.2c0-8.6-5.8-19.6-13.2-19.6Z" fill="#fff4dc"/><circle cx="19.4" cy="25" r="2.6" fill="#8fd6a9" stroke="none"/><circle cx="28.4" cy="31" r="3" fill="#ffb3cf" stroke="none"/><circle cx="27.2" cy="18" r="2" fill="#8fd0f0" stroke="none"/><path d="M15.8 18.6c1-3 2.6-5.2 4.6-6.4" stroke="#fff" stroke-width="2.4"/>',
  balloon:
    '<path d="M24.2 6c-7.4 0-12.4 5.6-12.4 12.6 0 8 6.4 14.4 12.4 15.6 6-1.2 12.4-7.6 12.4-15.6 0-7-5-12.6-12.4-12.6Z" fill="#ff7a8a"/><path d="M22.4 34.2h3.6l-1.8 2.6Z" fill="#ff7a8a" stroke-width="2"/><path d="M24.2 37c-2.6 2.2 2.4 3.8-.2 6.2" stroke-width="2"/><path d="M17 15.4c.8-2.6 2.6-4.4 5-5" stroke="#fff" stroke-width="2.4"/>',
  drift:
    '<path d="M9.6 33.8c4.8-12.6 16.4-19.8 29.4-18.8" stroke-width="3.4"/><path d="M32.8 9.4l7 5.8-6.2 6.8" stroke-width="3.4"/><circle cx="10.4" cy="40" r="3.6" fill="#ece6de" stroke-width="2"/><circle cx="17.6" cy="41.4" r="2.4" fill="#ece6de" stroke-width="1.8"/><path d="M22.6 40.8h7.4M33.4 40.8h3.6" stroke="#8a7a6a" stroke-width="2.8"/>',
  horn: '<path d="M7.6 20.2h6.6l16.6-9.4v26.8l-16.6-9.4H7.6Z" fill="#ffd15c"/><path d="M14.2 28.4l2.4 8.6h4.2l-1.6-7" fill="#ffd15c" stroke-width="2.3"/><path d="M35.4 18c1.8 1.6 2.8 3.8 2.8 6.4s-1 4.6-2.8 6.2M39.8 13.6c3 2.8 4.6 6.6 4.6 10.8s-1.6 7.8-4.6 10.4" stroke-width="2.6"/>',
  menu: '<path d="M10.4 14.4c9-.8 18-.6 27.4.2M10 24.4c9.2-.6 18.4-.4 27.8.2M10.4 34.4c9-.6 18-.6 27.4.2" stroke-width="3.8"/>',
  lv1: '<rect x="8.2" y="28.4" width="8.6" height="10.6" rx="2.6" fill="#8fd6a9"/><rect x="19.8" y="19.8" width="8.6" height="19.2" rx="2.6" fill="#efe4cf"/><rect x="31.4" y="11" width="8.6" height="28" rx="2.6" fill="#efe4cf"/>',
  lv2: '<rect x="8.2" y="28.4" width="8.6" height="10.6" rx="2.6" fill="#8fd6a9"/><rect x="19.8" y="19.8" width="8.6" height="19.2" rx="2.6" fill="#8fd6a9"/><rect x="31.4" y="11" width="8.6" height="28" rx="2.6" fill="#efe4cf"/>',
  lv3: '<rect x="8.2" y="28.4" width="8.6" height="10.6" rx="2.6" fill="#8fd6a9"/><rect x="19.8" y="19.8" width="8.6" height="19.2" rx="2.6" fill="#8fd6a9"/><rect x="31.4" y="11" width="8.6" height="28" rx="2.6" fill="#8fd6a9"/>',
  palette:
    '<path d="M24.2 6.8c-10 0-18 7.2-18 16.8 0 9 7 16.4 16.2 16.4 2.6 0 3.6-1.6 3-3.4-.8-2.2.6-4.2 3-4.2h4.2c5.6 0 9.4-3.8 9.4-9.2 0-9-8.2-16.4-17.8-16.4Z" fill="#fff1d6"/><circle cx="15.6" cy="20.6" r="3" fill="#ff7a6a" stroke-width="2"/><circle cx="23.6" cy="14.6" r="3" fill="#ffd15c" stroke-width="2"/><circle cx="32.4" cy="18.4" r="3" fill="#8fd0f0" stroke-width="2"/><circle cx="15.2" cy="29.8" r="3" fill="#8fd6a9" stroke-width="2"/>',
  soft: '<circle cx="24.2" cy="24.4" r="15" fill="#e9e1f2"/><circle cx="19.4" cy="20.6" r="5.4" fill="#f6ead2" stroke="none"/><circle cx="29.6" cy="29" r="4.2" fill="#d9ecf2" stroke="none"/>',
  bright:
    '<circle cx="24.2" cy="24.4" r="15" fill="#ff7a6a"/><circle cx="19.4" cy="20.6" r="5.4" fill="#ffd15c" stroke="none"/><circle cx="29.6" cy="29" r="4.2" fill="#5fb4e6" stroke="none"/>',
  btns: '<rect x="7.4" y="9.4" width="14" height="12" rx="3.6" fill="#ffd15c"/><rect x="26.6" y="9.4" width="14" height="12" rx="3.6" fill="#8fd0f0"/><rect x="7.4" y="26.6" width="14" height="12" rx="3.6" fill="#8fd6a9"/><rect x="26.6" y="26.6" width="14" height="12" rx="3.6" fill="#ff8fb8"/>',
  popup:
    '<rect x="7.6" y="13" width="30.4" height="25.6" rx="4.6" fill="#fff8ea"/><path d="M13.6 22h18.6M13.6 29h11.4" stroke-width="2.4"/><path d="M37.6 4.8l1.4 4.2 4.2 1.4-4.2 1.4-1.4 4.2-1.4-4.2-4.2-1.4 4.2-1.4Z" fill="#ffd15c" stroke-width="1.8"/>',
  sliders:
    '<path d="M9.6 14.4h28.8M9.6 24.2h28.8M9.6 34h28.8" stroke-width="3"/><circle cx="17" cy="14.4" r="4.6" fill="#ffd15c"/><circle cx="31" cy="24.2" r="4.6" fill="#8fd0f0"/><circle cx="21.4" cy="34" r="4.6" fill="#ff8fb8"/>',
  eye:
    '<path d="M4.8 24.4c4.6-8 11.4-12.2 19.4-12.2s14.8 4.2 19.4 12.2c-4.6 8-11.4 12.2-19.4 12.2S9.4 32.4 4.8 24.4Z" fill="#fff8ea"/><circle cx="24.2" cy="24.4" r="6.8" fill="#8fd0f0"/><circle cx="24.2" cy="24.4" r="2.8" fill="' +
    INK +
    '" stroke="none"/>',
};

export function ICON(n, s, cls) {
  const b = ICONS[n] || ICONS.star;
  return `<svg class="ico${cls ? ' ' + cls : ''}" width="${s || 28}" height="${s || 28}" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${b}</g></svg>`;
}

/* a picture from the hand-drawn emoji set (OpenMoji, loaded with the page; plain emoji until it arrives) */
export const pic = (e, s) => `<span class="pic"${s ? ` style="font-size:${s}px"` : ''}>${e}</span>`;

/* the LahLahLearn mascots as drawings */
export const MASCOT_ART = id => pipSVG(id === 'b-fox' ? 'fox' : id === 'b-cloud' ? 'cloud' : 'pip');

export const QUEST_IC = {
  coins: 'coin',
  stops: 'flag',
  three: 'star',
  swim: 'wave',
  dive: 'dive',
  jump: 'up',
  hello: 'hand',
  baby: 'heart',
  bounce: 'mushroom',
  drive: 'car',
  row: 'boat',
};

export const CAL_IC = ['coin', 'gem', 'coin', 'gift', 'coin', 'gem', 'trophy'];

export const MODE_ART = {
  adventure: ['b-fox', 'rainbow'],
  calm: ['b-cloud', 'leaf'],
  simple: ['b-pip', 'heart'],
  read: ['b-fox', 'open'],
  focus: ['b-pip', 'target'],
};

export const CAT_IC = {
  buddy: 'bunny',
  hat: 'hat',
  car: 'car',
  boat: 'boat',
  pet: 'butterfly',
  trail: 'sparkle',
  gear: 'mask',
  home: 'house',
  decor: 'flower',
};

export const TOD_IC = { auto: 'clock', sunrise: 'sunrise', day: 'sun', sunset: 'sunset', night: 'moon' };

/* a mascot drawing in a box of the given size */
export const ART = (id, w, h, cls) =>
  `<span class="art${cls ? ' ' + cls : ''}" style="width:${w}px;height:${h || Math.round(w * 1.22)}px">${MASCOT_ART(id)}</span>`;

/* a shop item's picture: the mascot drawing for friends, the hand-drawn emoji for everything else */
export const itemPic = (x, s) => (x.cat === 'buddy' ? ART(x.id, Math.round((s || 40) * 1.3)) : pic(x.icon, s));

export const priceHTML = x => ICON(x.gems ? 'gem' : 'coin', 17) + (x.gems || x.price || 0);

/* take emoji out of short messages and spoken text; pictures carry the meaning instead */
const EMO_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{FE0F}\u{200D}\u{20E3}]/gu;

export const noEmo = t =>
  String(t)
    .replace(EMO_RE, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([!?.,:])/g, '$1')
    .trim();

/* plain text to HTML: coins, gems, stars and pearls become drawn icons, other emoji are dropped */
export const withIcons = (t, s) =>
  noEmo(String(t).replace(/🪙/g, '\ue001c').replace(/💎/g, '\ue001g').replace(/⭐/g, '\ue001s').replace(/⚪/g, '\ue001p'))
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    .replace(/\ue001([cgsp])/g, (m, k) => ICON({ c: 'coin', g: 'gem', s: 'star', p: 'pearl' }[k], s || 20));

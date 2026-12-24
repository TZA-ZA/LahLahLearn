import { ZONES } from '../world/zones.js';

export let STICKERS, STK;

export const STK_CATS = [
  ['friends', 'Friends'],
  ['sea', 'Sea life'],
  ['places', 'Places'],
  ['babies', 'Babies'],
  ['badges', 'Badges'],
];

export function init() {
  /* ================= stickers ================= */
  STICKERS = [
    ['a-sheep', 'Fluffy sheep', '🐑', 'friends'],
    ['a-deer', 'Little deer', '🦌', 'friends'],
    ['a-crab', 'Beach crab', '🦀', 'friends'],
    ['a-turtle', 'Sea turtle', '🐢', 'friends'],
    ['a-bear', 'Gummy bear', '🧸', 'friends'],
    ['a-penguin', 'Penguin', '🐧', 'friends'],
    ['a-bigdino', 'Big dino', '🦕', 'friends'],
    ['a-raptor', 'Speedy dino', '🦖', 'friends'],
    ['a-unicorn', 'Unicorn', '🦄', 'friends'],
    ['a-duck', 'Duck family', '🦆', 'friends'],
    ['a-rabbit', 'Hoppy rabbit', '🐇', 'friends'],
    ['a-buffalo', 'Water buffalo', '🐃', 'friends'],
    ['a-orangutan', 'Orangutan', '🦧', 'friends'],
    ['a-camel', 'Camel', '🐪', 'friends'],
    ['a-alien', 'Moon friend', '👽', 'friends'],
    ['f-orange', 'Clownfish', '🐠', 'sea'],
    ['f-blue', 'Blue fish', '🐟', 'sea'],
    ['f-yellow', 'Sunny fish', '🐡', 'sea'],
    ['f-pink', 'Pink fish', '🐟', 'sea'],
    ['f-jelly', 'Jellyfish', '🎐', 'sea'],
    ['f-dolphin', 'Dolphin', '🐬', 'sea'],
    ['f-pearl', 'First pearl', '🦪', 'sea'],
    ['f-ship', 'Sunken ship', '🚢', 'sea'],
    ...ZONES.map((Z, i) => ['z-' + Z.id, Z.name, Z.icon, 'places']),
    ...ZONES.map((Z, i) => ['b-' + Z.id, 'All ' + Z.name + ' babies home', '💞', 'babies']),
    ['x-three', 'First 3 stars', '⭐', 'badges'],
    ['x-ten', 'Ten 3-star games', '🌟', 'badges'],
    ['x-swim', 'Swimmer', '🏊', 'badges'],
    ['x-dive', 'Deep diver', '🤿', 'badges'],
    ['x-jump', 'Super jumper', '🦘', 'badges'],
    ['x-chest', 'Treasure hunter', '💰', 'badges'],
    ['x-drive', 'Little driver', '🚗', 'badges'],
    ['x-row', 'Rowing star', '🚣', 'badges'],
    ['x-shop', 'Dress up', '👗', 'badges'],
    ['x-quest', 'Quest hero', '📜', 'badges'],
    ['x-week', '7 days of gifts', '📅', 'badges'],
    ['x-journey', 'Rainbow Castle', '🏆', 'badges'],
    ['x-moon', 'Rocket pilot', '🚀', 'badges'],
    ['x-onepiece', 'Lost Starlight Crown', '👑', 'badges'],
  ];
  STK = Object.fromEntries(STICKERS.map(s => [s[0], s]));
}

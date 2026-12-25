import { buddy3D, pipMesh } from '../../shared/buddies.js';

export const ISL = [
  { id: 'num', n: 'Numbers and sizes', d: 'Count apples, bigger or smaller, number order', go: 'explore-sec-num', c: '#f0a63c' },
  { id: 'shapes', n: 'Shapes and colours', d: 'Find shapes, colour hunt, shadows', go: 'explore-sec-shapes', c: '#4a90dc' },
  { id: 'read', n: 'Letters and words', d: 'Build words, letter sounds, opposites', go: 'explore-sec-read', c: '#e0765c' },
  { id: 'look', n: 'Look and remember', d: 'Odd one out and memory match', go: 'explore-sec-look', c: '#8f6bd1' },
  { id: 'adv', n: 'Adventures', d: 'Lantern Quest', go: 'explore-sec-adv', c: '#f08fb4' },
  { id: 'world', n: 'Our World', d: 'Climate, peace, goals', go: 'world', c: '#54b36a' },
];

export let ISLPOS = null;

export const islNew = () => true;

export function buddyMesh(T, k) {
  if (k !== 'fox' && k !== 'cloud') return pipMesh(T);
  const B = buddy3D(T, k, false),
    g = B.root;
  g.userData = B;
  return g;
}

export function set_ISLPOS(value) {
  return (ISLPOS = value);
}

/* Reading a sentence out loud and knowing when it is finished. */
import { setSayNext } from '../../app/voice/moods.js';
import { stopSay } from '../../app/voice/playback.js';
import { say } from '../../app/voice/say.js';

/** Says one sentence, then calls `done`. Returns a function that stops it. */
export function tell(text: string, done: () => void): () => void {
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    done();
  };
  stopSay();
  const heard = say(text);
  // a device without a voice still moves on, after the time it takes to read the words
  const late = window.setTimeout(end, heard ? 5000 + text.length * 170 : 1600 + text.length * 60);
  if (heard) setSayNext(end);
  return () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    stopSay();
  };
}
export { stopSay };

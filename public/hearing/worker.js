/* Knows sounds. It runs beside the page, so a lesson never stops while it listens. It gets one second of sound, says what
   it hears and forgets it again. Nothing is kept and nothing is sent anywhere.
   The model is YAMNet and the library is MediaPipe Tasks Audio, both by Google (Apache License 2.0, see LICENSE.txt).
   The library is pinned to a release that sends no usage data to its maker. */
self.exports = {};
self.module = { exports: self.exports };
importScripts('audio_bundle.js');
const { AudioClassifier, FilesetResolver } = self.module.exports;
delete self.module;
delete self.exports;
// The library asks for something to draw on, also for sound, where it is never used. Older iPads have none in a worker
self.document ??= { createElement: () => ({}) };

let model = null;
onmessage = async e => {
  const { id, names, sound, rate } = e.data;
  try {
    if (names) {
      const files = await FilesetResolver.forAudioTasks('.');
      model = await AudioClassifier.createFromOptions(files, {
        baseOptions: { modelAssetPath: 'yamnet.tflite' },
        // only these sounds matter to us, so only these are told to the page
        categoryAllowlist: names,
      });
      // the first sound takes much longer than the others, so it is one that nobody waits for
      model.classify(new Float32Array(16000), 16000);
      return postMessage({ id, ok: true });
    }
    const heard = model.classify(sound, rate)[0];
    postMessage({
      id,
      heard: heard ? heard.classifications[0].categories.map(c => ({ categoryName: c.categoryName, score: c.score })) : [],
    });
  } catch (x) {
    postMessage({ id, problem: String(x) });
  }
};

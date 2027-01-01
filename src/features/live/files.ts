/* The files of the voice that is made on the device: the model (Supertonic 3, in parts of at most 24 MB), its speakers
   and letters, and the engine that runs it. Each one is checked before it is used. */
export const FILES: Readonly<Record<string, readonly [bytes: number, sha256: string]>> = {
  'duration_predictor.0.bin': [3700147, 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db'],
  'engine.wasm': [14848852, '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
  'letters.bin': [262144, '8402ca48e5189a8950138580b0fff64db6f072f24ac07cd54ba8b2fbb9883b30'],
  'speakers.bin': [517120, '7acf4f9e7d15ec8ddaf71fd0d480a21d53770e6bbae6942f249cbf0390c59f5b'],
  'text_encoder.0.bin': [24000000, '17d7c10c80c9b379e67a40ef6f66812994db9bebf558edd4f7bb1eeb19b684b6'],
  'text_encoder.1.bin': [12416150, '2b702a2e3c31fdfddabff358c706edb1fa08a42bb9689ddcff7d1a691f211e5f'],
  'vector_estimator.0.bin': [24000000, 'e3107b9493408a256a6c6037fd8ffb74aa5a689261567be8e009f6097bd6dd4c'],
  'vector_estimator.1.bin': [24000000, '6338e1d695c8a2979b869ac237c11a128f5213fa3eebff33914cb725ca2fce21'],
  'vector_estimator.2.bin': [24000000, '0780fe404883a4cbcd727bcbb12f7ec7ed95c355c9c7aecc8c6a3f2068dd138e'],
  'vector_estimator.3.bin': [6400833, '276b5bd246b60259c3cfd8ee19b1b6dadbe2f73fb2a03cdfd3cc96324af430e4'],
  'vocoder.0.bin': [24000000, '7211c8db923c996e40eed69e455795a7f647bd896c0b21c80f7d46eff3a05f10'],
  'vocoder.1.bin': [1991073, '0667dec7f3fc6461a6f463871619c3cdb9856c245e226793df4bd3147f6d962d'],
};
export const ALL = Object.values(FILES).reduce((s, [n]) => s + n, 0);

/* Camera helpers. Pictures are read on this device and dropped straight away.
   The library is pinned to the last release that sends no usage data to its maker. The library and the models it
   needs are served from our own site, so nobody else learns that a camera was switched on. */
import type { FaceLandmarker, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';

const model = (name: string): string => new URL(`vision/models/${name}.task`, document.baseURI).href;
const load = async () => {
  const v = await import('@mediapipe/tasks-vision');
  return { v, files: await v.FilesetResolver.forVisionTasks(new URL('vision', document.baseURI).href) };
};
let lib: ReturnType<typeof load> | null = null;
const library = () => {
  lib ??= load().catch(e => {
    lib = null;
    throw e;
  });
  return lib;
};

/** The graphics chip is faster, but some phones and older laptops refuse it. */
async function eitherChip<T>(make: (delegate: 'GPU' | 'CPU') => Promise<T>): Promise<T> {
  try {
    return await make('GPU');
  } catch {
    return make('CPU');
  }
}

export async function handModel(numHands = 1): Promise<HandLandmarker> {
  const { v, files } = await library();
  return eitherChip(delegate =>
    v.HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: model('hand_landmarker'), delegate },
      runningMode: 'VIDEO',
      numHands,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    }),
  );
}

export async function faceModel(numFaces = 2): Promise<FaceLandmarker> {
  const { v, files } = await library();
  return eitherChip(delegate =>
    v.FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: model('face_landmarker'), delegate },
      runningMode: 'VIDEO',
      numFaces,
      minFaceDetectionConfidence: 0.55,
      minFacePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    }),
  );
}

/** `quick` is a smaller model for slow devices: about twice as fast and a little less exact. */
export async function poseModel(numPoses = 2, quick = false): Promise<PoseLandmarker> {
  const { v, files } = await library();
  return eitherChip(delegate =>
    v.PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: model(quick ? 'pose_landmarker_lite' : 'pose_landmarker_full'), delegate },
      runningMode: 'VIDEO',
      numPoses,
      minPoseDetectionConfidence: 0.55,
      minPosePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    }),
  );
}

export type CameraProblem = 'blocked' | 'none' | 'busy';
/** Cameras that are running. A phone can lose the first picture when the same camera is opened twice, so a second screen gets a copy of it. */
const running = new Set<MediaStream>();
const alive = (s: MediaStream): boolean => s.getVideoTracks().some(t => t.readyState === 'live');

export async function openCamera(video: HTMLVideoElement, want: MediaTrackConstraints = {}): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw 'none' satisfies CameraProblem;
  for (const s of running) if (!alive(s)) running.delete(s);
  let stream = [...running][0]?.clone();
  if (!stream || !alive(stream))
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        // more dots on a face that is far away; the browser picks something smaller when the camera has less
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24 }, ...want },
      });
    } catch (e) {
      const n = (e as DOMException).name;
      throw (
        n === 'NotAllowedError' || n === 'SecurityError'
          ? 'blocked'
          : n === 'NotFoundError' || n === 'OverconstrainedError'
            ? 'none'
            : 'busy'
      ) satisfies CameraProblem;
    }
  running.add(stream);
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();
  return stream;
}
export const closeCamera = (stream: MediaStream | null | undefined): void => {
  if (!stream) return;
  stream.getTracks().forEach(t => t.stop());
  running.delete(stream);
};

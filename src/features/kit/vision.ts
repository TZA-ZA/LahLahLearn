/* Camera helpers. Pictures are read on this device and dropped straight away.
   The library is pinned to the last release that sends no usage data to its maker, and it is served from our own site. */
import type { FaceLandmarker, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';

const MODELS = 'https://storage.googleapis.com/mediapipe-models/';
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
      baseOptions: { modelAssetPath: MODELS + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate },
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
      baseOptions: { modelAssetPath: MODELS + 'face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate },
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

export type PoseSize = 'lite' | 'full' | 'heavy';
export async function poseModel(size: PoseSize = 'full', numPoses = 2): Promise<PoseLandmarker> {
  const { v, files } = await library();
  return eitherChip(delegate =>
    v.PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${MODELS}pose_landmarker/pose_landmarker_${size}/float16/1/pose_landmarker_${size}.task`, delegate },
      runningMode: 'VIDEO',
      numPoses,
      minPoseDetectionConfidence: 0.55,
      minPosePresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    }),
  );
}

export type CameraProblem = 'blocked' | 'none' | 'busy';
export async function openCamera(video: HTMLVideoElement, want: MediaTrackConstraints = {}): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw 'none' satisfies CameraProblem;
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, ...want },
    });
  } catch (e) {
    const n = (e as DOMException).name;
    throw (
      n === 'NotAllowedError' || n === 'SecurityError' ? 'blocked' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'none' : 'busy'
    ) satisfies CameraProblem;
  }
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();
  return stream;
}
export const closeCamera = (stream: MediaStream | null | undefined): void => stream?.getTracks().forEach(t => t.stop());

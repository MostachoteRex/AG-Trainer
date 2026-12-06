import { poseFor, type Pose } from "../domain/exercisePose";
import type { Exercise } from "../types/domain";

// Trazos del pictograma (copiados de POSES en el prototipo v8). viewBox 0 0 60 60.
const POSES: Record<Pose, React.ReactNode> = {
  stand: <><circle cx="30" cy="10" r="5" /><path d="M30 16V36M30 22L18 32M30 22L42 32M30 36L24 54M30 36L36 54" /></>,
  push: <><circle cx="10" cy="30" r="5" /><path d="M15 32L46 38M24 34V50M46 38L56 48" /></>,
  squat: <><circle cx="26" cy="11" r="5" /><path d="M27 17L23 33L38 36L36 54M27 22L42 24" /></>,
  hinge: <><circle cx="14" cy="22" r="5" /><path d="M19 25L38 33L36 54M24 27L27 43" /></>,
  lunge: <><circle cx="30" cy="10" r="5" /><path d="M30 16V34M30 34L42 36V54M30 34L18 44L12 54M30 22L20 30M30 22L40 30" /></>,
  pull: <><circle cx="16" cy="14" r="5" /><path d="M19 19L32 34L30 54M22 22L40 22L34 30M32 34L40 54" /></>,
  press: <><circle cx="30" cy="16" r="5" /><path d="M30 22V38M30 38L24 54M30 38L36 54M30 26L20 12L20 4M30 26L40 12L40 4" /></>,
  bridge: <><circle cx="8" cy="46" r="5" /><path d="M13 48L30 34L44 40V52M13 48H4M30 34L26 52" /></>,
  run: <><circle cx="34" cy="10" r="5" /><path d="M33 16L28 34M28 34L40 44L36 54M28 34L18 42L12 52M33 20L44 26M33 20L22 26" /></>,
};

export function ExerciseThumb({ exercise, size = 64 }: { exercise: Exercise; size?: number }) {
  if (exercise.image_url?.startsWith("https://"))
    return (
      <img className="exthumb" width={size} height={size} alt={exercise.name}
        loading="lazy" referrerPolicy="no-referrer" src={exercise.image_url} />
    );
  return (
    <svg className="exthumb picto" width={size} height={size} viewBox="0 0 60 60" fill="none"
      stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
      role="img" aria-label="Pictograma orientativo">
      {POSES[poseFor(exercise)]}
    </svg>
  );
}

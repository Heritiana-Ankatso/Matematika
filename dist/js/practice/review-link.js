// Practice results into Réviser. Only the first counted attempt of an item is recorded, and only for an objective the
// visitor already enrolled (nothing is enrolled behind their back). `store` is review-state.js (or any object with
// `update(fn, kind)`); with no store nothing happens. Pure apart from the store.
import { grade as reviewGrade, isEnrolled, dayNumber, validId } from '../review-model.js';
import { reviewGradeFor } from './grade.js';

/** Returns true when a card was graded. */
export function recordFirstAttempt(item, result, store, now = new Date()) {
  if (!store || !item || !result || !result.counts || !validId(item.objective)) return false;
  let graded = false;
  store.update((state) => {
    if (!isEnrolled(state, item.objective)) return state;
    graded = true;
    return reviewGrade(state, item.objective, reviewGradeFor(result), dayNumber(now));
  }, 'practice');
  return graded;
}

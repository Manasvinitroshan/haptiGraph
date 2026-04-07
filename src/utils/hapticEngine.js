/**
 * hapticEngine.js
 *
 * Pure haptic logic — no React, no UI.
 * Extracted here to break the circular dependency:
 *   HapticController (UI) ↔ useHaptics (hook) ↔ useAdaptiveHaptics (hook)
 *
 * Exports:
 *   buildHapticSequence(graphData) → HapticEvent[]
 *   playHapticEvent(event)
 */

import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  FEATURE_PATTERNS,
  PLAYBACK,
  curvatureToDelay,
  slopeToImpactType,
} from '../constants/hapticsConfig';

const HAPTIC_OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

/**
 * Converts structured graph data into a flat array of HapticEvents.
 * Each event includes slope + curvature for the adaptive engine.
 */
export function buildHapticSequence(graphData) {
  if (!graphData?.points?.length) return [];

  const { points, slope = [], curvature = [], features = {} } = graphData;
  const { peaks = [], valleys = [], zeroCrossings = [] } = features;
  const tol = PLAYBACK.featureMatchTolerance;

  const slopeMap     = new Map(slope.map((s) => [s.x, s.dy]));
  const curvatureMap = new Map(curvature.map((c) => [c.x, c.d2y]));

  const peakXs   = peaks.map((p) => p.x);
  const valleyXs = valleys.map((v) => v.x);
  const zeroXs   = zeroCrossings.map((z) => z.x);

  const nearAny = (xs, x) => xs.some((fx) => Math.abs(fx - x) <= tol);

  const limit    = Math.min(points.length, PLAYBACK.maxPoints);
  const sequence = [];

  for (let i = 0; i < limit; i++) {
    const { x } = points[i];
    const xKey  = parseFloat(x.toFixed(4));
    const dy    = slopeMap.get(xKey)     ?? slopeMap.get(x)     ?? 0;
    const d2y   = curvatureMap.get(xKey) ?? curvatureMap.get(x) ?? 0;

    const baseType  = slopeToImpactType(dy);
    const baseDelay = curvatureToDelay(d2y);

    let featureKey;
    if      (nearAny(peakXs,   x)) featureKey = 'peak';
    else if (nearAny(valleyXs, x)) featureKey = 'valley';
    else if (nearAny(zeroXs,   x)) featureKey = 'zeroCrossing';

    sequence.push({
      type:      featureKey ? FEATURE_PATTERNS[featureKey] : baseType,
      delay:     featureKey ? baseDelay + PLAYBACK.featurePauseMs : baseDelay,
      feature:   featureKey,
      slope:     dy,
      curvature: d2y,
    });
  }

  return sequence;
}

/**
 * Fires a single haptic event via the native haptic engine.
 * Fails silently if device has no haptics.
 */
export function playHapticEvent(event) {
  try {
    ReactNativeHapticFeedback.trigger(event.type, HAPTIC_OPTIONS);
  } catch {
    // Device may not support haptics — fail silently
  }
}

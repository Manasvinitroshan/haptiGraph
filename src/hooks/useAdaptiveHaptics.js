/**
 * useAdaptiveHaptics.js
 *
 * React hook — the closed-loop RLHF integration layer.
 *
 * Flow:
 *
 *   1. playAdaptiveHaptics(graphData)
 *      ┌─ for each graph point:
 *      │    getAdaptiveHaptic(point, bandit)   ← epsilon-greedy action selection
 *      │    playHapticEvent(event)             ← fire native haptic
 *      │    record {stateKey, actionIdx}       ← store for later reward update
 *      └─ setStatus('done') when finished
 *
 *   2. submitUserFeedback(userGuess, confidence, trueFunction)
 *      ┌─ computeReward(trueFunction, guess, responseTime, confidence)
 *      │    for every (stateKey, actionIdx) recorded this session:
 *      │       bandit.update(stateKey, actionIdx, reward)
 *      └─ interactionLogger.logInteraction(fullRecord)
 *
 * Exposes an interface compatible with the existing HapticController so it
 * can be dropped in as a replacement without changing the control UI.
 *
 * Extra fields vs useHaptics:
 *   sessionReady       boolean   true when status === 'done' (show guess form)
 *   lastReward         number|null   reward from the most recent feedback
 *   lastBreakdown      object|null   reward breakdown for display
 *   submitUserFeedback fn
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { buildHapticSequence, playHapticEvent } from '../utils/hapticEngine';
import { getAdaptiveHaptic, updateModel } from '../ml/adaptiveEngine';
import interactionLogger from '../ml/interactionLogger';
import banditModel from '../ml/banditModel';
import { computeReward } from '../ml/rewardModel';

// ─── Hook ─────────────────────────────────────────────────────────────────────

export default function useAdaptiveHaptics() {

  // ── Playback state ──────────────────────────────────────────────────────────
  const [isPlaying,    setIsPlaying]    = useState(false);
  const [isPaused,     setIsPaused]     = useState(false);
  const [progress,     setProgress]     = useState(0);
  const [status,       setStatus]       = useState('idle');

  // ── ML-specific state ────────────────────────────────────────────────────────
  const [lastReward,    setLastReward]    = useState(null);
  const [lastBreakdown, setLastBreakdown] = useState(null);

  // ── Control refs ─────────────────────────────────────────────────────────────
  const cancelledRef = useRef(false);
  const pausedRef    = useRef(false);
  const indexRef     = useRef(0);
  const totalRef     = useRef(0);

  // ── Session tracking refs (not state — updated during async loop) ────────────
  /**
   * Records every (stateKey, actionIdx) pair fired in this session so
   * submitUserFeedback can apply the same reward to all of them.
   * @type {React.MutableRefObject<Array<{stateKey: string, actionIdx: number, action: object}>>}
   */
  const sessionActionsRef    = useRef([]);
  /** Unix ms timestamp when playback started (for responseTime calculation). */
  const sessionStartTimeRef  = useRef(0);
  /** Unix ms timestamp when playback completed (start of user response window). */
  const playbackDoneTimeRef  = useRef(0);

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const waitWhilePaused = useCallback(async () => {
    while (pausedRef.current && !cancelledRef.current) {
      await sleep(50);
    }
  }, []);

  // ── Enrich sequence with per-point slope/curvature ───────────────────────────

  /**
   * buildHapticSequence only stores type/delay/feature. We need slope + curvature
   * per point for the bandit state. This rebuilds those maps from graphData
   * and attaches them to each sequence event.
   *
   * @param {Object} graphData  Output of parseEquationAdvanced()
   * @returns {Array<Object>}   Enriched events with .slope and .curvature added
   */
  function enrichSequence(graphData) {
    const sequence = buildHapticSequence(graphData);
    if (!sequence.length) return sequence;

    const { points = [], slope = [], curvature = [] } = graphData;

    const slopeMap     = new Map(slope.map((s)     => [s.x, s.dy]));
    const curvatureMap = new Map(curvature.map((c) => [c.x, c.d2y]));

    return sequence.map((event, i) => {
      const x    = points[i]?.x ?? 0;
      const xKey = parseFloat(x.toFixed(4));
      return {
        ...event,
        slope:     slopeMap.get(xKey)     ?? slopeMap.get(x)     ?? 0,
        curvature: curvatureMap.get(xKey) ?? curvatureMap.get(x) ?? 0,
      };
    });
  }

  // ── Core playback loop ───────────────────────────────────────────────────────

  const runLoop = useCallback(async (sequence) => {
    const total = sequence.length;
    totalRef.current = total;

    for (let i = 0; i < total; i++) {
      if (cancelledRef.current) break;

      if (pausedRef.current) {
        indexRef.current = i;
        await waitWhilePaused();
        if (cancelledRef.current) break;
      }

      const event = sequence[i];

      // ── Adaptive action selection ──────────────────────────────────────────
      const adaptiveEvent = getAdaptiveHaptic(
        { slope: event.slope, curvature: event.curvature, feature: event.feature },
        banditModel,
      );

      // ── Fire haptic ────────────────────────────────────────────────────────
      playHapticEvent(adaptiveEvent);

      // ── Record session action ──────────────────────────────────────────────
      sessionActionsRef.current.push({
        stateKey:  adaptiveEvent.stateKey,
        actionIdx: adaptiveEvent.actionIdx,
        action:    adaptiveEvent.action,
      });

      // ── Progress tracking ──────────────────────────────────────────────────
      indexRef.current = i;
      setProgress((i + 1) / total);

      // ── Inter-pulse delay ──────────────────────────────────────────────────
      if (i < total - 1) {
        await sleep(adaptiveEvent.delay);
      }
    }

    if (!cancelledRef.current) {
      playbackDoneTimeRef.current = Date.now();
      setStatus('done');
      setIsPlaying(false);
      setIsPaused(false);
      setProgress(1);
    }
  }, [waitWhilePaused]);

  // ── Public API ───────────────────────────────────────────────────────────────

  /**
   * Start adaptive haptic playback for the given graph data.
   * No-ops if already playing.
   *
   * @param {{ points, slope, curvature, features }} graphData
   */
  const playAdaptiveHaptics = useCallback((graphData) => {
    if (isPlaying) return;
    if (!graphData?.points?.length) {
      setStatus('idle');
      return;
    }

    const sequence = enrichSequence(graphData);
    if (!sequence.length) {
      setStatus('idle');
      return;
    }

    // Reset refs
    cancelledRef.current        = false;
    pausedRef.current           = false;
    indexRef.current            = 0;
    sessionActionsRef.current   = [];
    sessionStartTimeRef.current = Date.now();
    playbackDoneTimeRef.current = 0;

    setProgress(0);
    setLastReward(null);
    setLastBreakdown(null);
    setIsPlaying(true);
    setIsPaused(false);
    setStatus('playing');

    runLoop(sequence);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, runLoop]);

  // Alias so the existing HapticController can call startHaptics(graphData)
  const startHaptics = playAdaptiveHaptics;

  const stopHaptics = useCallback(() => {
    cancelledRef.current = true;
    pausedRef.current    = false;
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    setStatus('stopped');
  }, []);

  const pauseHaptics = useCallback(() => {
    if (!isPlaying || isPaused) return;
    pausedRef.current = true;
    setIsPaused(true);
    setStatus('paused');
  }, [isPlaying, isPaused]);

  const resumeHaptics = useCallback(() => {
    if (!isPlaying || !isPaused) return;
    pausedRef.current = false;
    setIsPaused(false);
    setStatus('playing');
  }, [isPlaying, isPaused]);

  /**
   * Submit the user's function guess and close the RLHF loop.
   *
   * 1. Computes reward from guess accuracy, response time, and confidence.
   * 2. Updates the bandit Q-table for every (state, action) pair from this session.
   * 3. Logs the full interaction to interactionLogger.
   *
   * @param {string} userGuess       Equation the user typed (e.g. "x^2").
   * @param {number} confidence      0–1  (0 = not sure, 1 = very confident).
   * @param {string} trueFunction    The actual equation that was played.
   * @returns {{ reward: number, breakdown: Object }}
   */
  const submitUserFeedback = useCallback((userGuess, confidence, trueFunction) => {
    const responseTime = playbackDoneTimeRef.current > 0
      ? Date.now() - playbackDoneTimeRef.current
      : 0;

    // ── Compute reward ────────────────────────────────────────────────────────
    const { reward, breakdown } = computeReward({
      trueFunction: trueFunction ?? '',
      userGuess:    userGuess    ?? '',
      responseTime,
      confidence:   confidence   ?? 0,
    });

    // ── Update bandit for every action taken this session ─────────────────────
    // All points in the session get the same terminal reward signal.
    // This is valid for a bandit because there is no temporal credit assignment
    // problem — the whole session was encoded under these haptic choices.
    const sessionActions = sessionActionsRef.current;
    for (const { stateKey, actionIdx } of sessionActions) {
      updateModel(stateKey, actionIdx, reward, banditModel);
    }

    // ── Build representative state/action summary for the log ─────────────────
    // Use the most frequent state + action from the session as the log record.
    const stateCounts  = {};
    const actionCounts = [0, 0, 0];
    for (const { stateKey, actionIdx, action } of sessionActions) {
      stateCounts[stateKey]    = (stateCounts[stateKey] ?? 0) + 1;
      actionCounts[actionIdx]++;
    }

    const dominantStateKey = Object.entries(stateCounts)
      .sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'low_flat';
    const dominantActionIdx = actionCounts.indexOf(Math.max(...actionCounts));
    const dominantAction    = sessionActions.find((s) => s.actionIdx === dominantActionIdx)?.action
      ?? { intensity: 1.0, frequency: 150, duration: 80 };

    const [slopeBucket, curvatureBucket] = dominantStateKey.split('_');

    // ── Log interaction ───────────────────────────────────────────────────────
    interactionLogger.logInteraction({
      state: {
        slope:     slopeBucket     ?? 'unknown',
        curvature: curvatureBucket ?? 'unknown',
      },
      action: {
        intensity: dominantAction.intensity,
        frequency: dominantAction.frequency,
        duration:  dominantAction.duration,
      },
      userGuess:    userGuess    ?? '',
      trueFunction: trueFunction ?? '',
      responseTime,
      confidence:   confidence   ?? 0,
      reward,
      timestamp: Date.now(),
    });

    // ── Update UI state ───────────────────────────────────────────────────────
    setLastReward(reward);
    setLastBreakdown(breakdown);

    // Reset session action log for the next session
    sessionActionsRef.current = [];

    return { reward, breakdown };
  }, []);

  // ── Cleanup on unmount ────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      pausedRef.current    = false;
    };
  }, []);

  // ── Derived status label ──────────────────────────────────────────────────────
  const statusLabel = {
    idle:    'Ready',
    playing: `Playing… ${Math.round(progress * 100)}%`,
    paused:  `Paused at ${Math.round(progress * 100)}%`,
    stopped: 'Stopped',
    done:    'Complete — enter your guess below',
  }[status] ?? 'Ready';

  return {
    // Standard playback interface (compatible with HapticController)
    isPlaying,
    isPaused,
    progress,
    status,
    statusLabel,
    startHaptics,
    stopHaptics,
    pauseHaptics,
    resumeHaptics,
    // Adaptive/RLHF interface
    playAdaptiveHaptics,
    submitUserFeedback,
    sessionReady:  status === 'done',
    lastReward,
    lastBreakdown,
  };
}

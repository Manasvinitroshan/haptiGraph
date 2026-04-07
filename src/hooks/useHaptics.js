/**
 * useHaptics.js
 *
 * React hook that manages the full haptic playback lifecycle.
 *
 * Exposes:
 *   startHaptics(graphData)  — begin playback
 *   stopHaptics()            — cancel immediately
 *   pauseHaptics()           — pause at current position
 *   resumeHaptics()          — resume from pause
 *
 * State:
 *   isPlaying   boolean
 *   isPaused    boolean
 *   progress    0–1  (fraction of points played)
 *   status      'idle' | 'playing' | 'paused' | 'stopped' | 'done'
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { buildHapticSequence, playHapticEvent } from '../utils/hapticEngine';

// ─── Types ────────────────────────────────────────────────────────────────────
// status: 'idle' | 'playing' | 'paused' | 'stopped' | 'done'

export default function useHaptics() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused,  setIsPaused]  = useState(false);
  const [progress,  setProgress]  = useState(0);
  const [status,    setStatus]    = useState('idle');

  // Mutable refs — safe to read/write inside async loops without stale closures
  const cancelledRef  = useRef(false);  // stop signal
  const pausedRef     = useRef(false);  // pause signal
  const sequenceRef   = useRef([]);     // current haptic event list
  const indexRef      = useRef(0);      // current playback position
  const totalRef      = useRef(0);      // total events in sequence

  // ── Helpers ────────────────────────────────────────────────────────────────

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /**
   * Polls until the pause flag is cleared or playback is cancelled.
   * Checks every 50ms — cheap and responsive.
   */
  const waitWhilePaused = useCallback(async () => {
    while (pausedRef.current && !cancelledRef.current) {
      await sleep(50);
    }
  }, []);

  // ── Core playback loop ─────────────────────────────────────────────────────

  /**
   * Runs the haptic sequence asynchronously from a given start index.
   * Reads cancelledRef / pausedRef on every iteration so stop/pause
   * are responsive without any race conditions.
   */
  const runLoop = useCallback(async (sequence, startIndex = 0) => {
    const total = sequence.length;

    for (let i = startIndex; i < total; i++) {
      // ── Stop signal ───────────────────────────────────────────────────────
      if (cancelledRef.current) break;

      // ── Pause signal ──────────────────────────────────────────────────────
      if (pausedRef.current) {
        indexRef.current = i;   // save position before suspending
        await waitWhilePaused();
        if (cancelledRef.current) break;
      }

      const event = sequence[i];

      // ── Fire haptic ───────────────────────────────────────────────────────
      playHapticEvent(event);

      // ── Update progress ───────────────────────────────────────────────────
      indexRef.current = i;
      setProgress((i + 1) / total);

      // ── Delay before next pulse ───────────────────────────────────────────
      if (i < total - 1) {
        await sleep(event.delay);
      }
    }

    // ── Finalise state (only if not cancelled mid-loop) ────────────────────
    if (!cancelledRef.current) {
      setStatus('done');
      setIsPlaying(false);
      setIsPaused(false);
      setProgress(1);
    }
  }, [waitWhilePaused]);

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Begin haptic playback for the given graph data.
   * Silently no-ops if already playing; call stopHaptics() first to restart.
   *
   * @param {{ points, slope, curvature, features }} graphData
   */
  const startHaptics = useCallback((graphData) => {
    if (isPlaying) return;
    if (!graphData?.points?.length) {
      setStatus('idle');
      return;
    }

    // Build the semantic haptic sequence from graph data (compiled once)
    const sequence = buildHapticSequence(graphData);
    if (!sequence.length) {
      setStatus('idle');
      return;
    }

    // Reset all control refs
    cancelledRef.current = false;
    pausedRef.current    = false;
    indexRef.current     = 0;
    totalRef.current     = sequence.length;
    sequenceRef.current  = sequence;

    setProgress(0);
    setIsPlaying(true);
    setIsPaused(false);
    setStatus('playing');

    // Kick off loop — fire and forget (state is managed inside runLoop)
    runLoop(sequence, 0);
  }, [isPlaying, runLoop]);

  /**
   * Immediately cancel ongoing playback.
   * Resets progress and status to stopped.
   */
  const stopHaptics = useCallback(() => {
    cancelledRef.current = true;
    pausedRef.current    = false;   // unblock waitWhilePaused so the loop exits
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    setStatus('stopped');
  }, []);

  /**
   * Suspend playback at the current point.
   * Call resumeHaptics() to continue from where it left off.
   */
  const pauseHaptics = useCallback(() => {
    if (!isPlaying || isPaused) return;
    pausedRef.current = true;
    setIsPaused(true);
    setStatus('paused');
  }, [isPlaying, isPaused]);

  /**
   * Resume a paused playback session.
   */
  const resumeHaptics = useCallback(() => {
    if (!isPlaying || !isPaused) return;
    pausedRef.current = false;
    setIsPaused(false);
    setStatus('playing');
  }, [isPlaying, isPaused]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      // Signal the async loop to exit so it doesn't update unmounted state
      cancelledRef.current = true;
      pausedRef.current    = false;
    };
  }, []);

  // ── Derived label for UI ───────────────────────────────────────────────────
  const statusLabel = {
    idle:    'Ready',
    playing: `Playing… ${Math.round(progress * 100)}%`,
    paused:  `Paused at ${Math.round(progress * 100)}%`,
    stopped: 'Stopped',
    done:    'Complete',
  }[status] ?? 'Ready';

  return {
    // State
    isPlaying,
    isPaused,
    progress,
    status,
    statusLabel,
    // Actions
    startHaptics,
    stopHaptics,
    pauseHaptics,
    resumeHaptics,
  };
}

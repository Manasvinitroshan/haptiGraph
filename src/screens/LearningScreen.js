import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import GraphVisualizer from '../components/GraphVisualizer';
import HapticController from '../components/HapticController';
import useAdaptiveHaptics from '../hooks/useAdaptiveHaptics';

// ─── Confidence levels ────────────────────────────────────────────────────────

const CONFIDENCE_OPTIONS = [
  { label: 'Not sure', value: 0.2 },
  { label: 'Maybe',    value: 0.5 },
  { label: 'Certain',  value: 0.9 },
];

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function LearningScreen({ equation, graphData, onBack }) {
  const haptics = useAdaptiveHaptics();

  const [guess,      setGuess]      = useState('');
  const [confidence, setConfidence] = useState(null);   // selected confidence value
  const [submitted,  setSubmitted]  = useState(false);

  const peaks         = graphData?.features?.peaks?.length ?? 0;
  const valleys       = graphData?.features?.valleys?.length ?? 0;
  const zeroCrossings = graphData?.features?.zeroCrossings?.length ?? 0;

  // ── Reset guess state when a new session starts ────────────────────────────
  const handlePlay = () => {
    setGuess('');
    setConfidence(null);
    setSubmitted(false);
    haptics.playAdaptiveHaptics(graphData);
  };

  // ── Submit feedback and close the RLHF loop ────────────────────────────────
  const handleSubmit = () => {
    if (!guess.trim() || confidence === null) return;
    haptics.submitUserFeedback(guess.trim(), confidence, equation);
    setSubmitted(true);
  };

  const rewardPercent = haptics.lastReward !== null
    ? Math.round(haptics.lastReward * 100)
    : null;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to home">
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Learning Session</Text>
        <Text style={styles.subtitle}>{equation}</Text>
      </View>

      {/* ── Graph ───────────────────────────────────────────────────────── */}
      <GraphVisualizer data={graphData} showFeatures showSlope={false} />

      {/* ── Feature summary ─────────────────────────────────────────────── */}
      {graphData && (
        <View style={styles.statsRow}>
          <StatBadge color="#ff4f4f" label="Peaks"          value={peaks} />
          <StatBadge color="#4faaff" label="Valleys"        value={valleys} />
          <StatBadge color="#4fff91" label="Zero crossings" value={zeroCrossings} />
        </View>
      )}

      {/* ── DEBUG — remove after confirming ────────────────────────────── */}
      <Text style={{ color: '#ff0', fontSize: 12, textAlign: 'center' }}>
        status: {haptics.status} | sessionReady: {String(haptics.sessionReady)} | submitted: {String(submitted)}
      </Text>

      {/* ── Haptic controls ─────────────────────────────────────────────── */}
      {/*
          Pass the adaptive haptics object so HapticController uses the
          bandit-driven playback instead of its internal useHaptics().
          Override the Play button press to reset guess state first.
      */}
      <HapticController
        graphData={graphData}
        haptics={{
          ...haptics,
          // Intercept startHaptics to reset guess UI before playing
          startHaptics: handlePlay,
        }}
      />

      {/* ── Guess panel — shown after playback completes or stops ──────────── */}
      {(haptics.status === 'done' || haptics.status === 'stopped') && !submitted && (
        <GuessPanel
          guess={guess}
          onGuessChange={setGuess}
          confidence={confidence}
          onConfidenceChange={setConfidence}
          onSubmit={handleSubmit}
          canSubmit={!!guess.trim() && confidence !== null}
        />
      )}

      {/* ── Reward result — shown after submission ───────────────────────── */}
      {submitted && haptics.lastBreakdown && (
        <RewardPanel
          reward={rewardPercent}
          breakdown={haptics.lastBreakdown}
          onPlayAgain={() => {
            setSubmitted(false);
            setGuess('');
            setConfidence(null);
          }}
        />
      )}

    </ScrollView>
  );
}

// ─── GuessPanel ───────────────────────────────────────────────────────────────

function GuessPanel({ guess, onGuessChange, confidence, onConfidenceChange, onSubmit, canSubmit }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>What function did you feel?</Text>
      <Text style={styles.panelSubtitle}>
        Type the equation — e.g. x^2, sin(x), x^3 + 2x
      </Text>

      {/* Equation input */}
      <TextInput
        style={styles.input}
        value={guess}
        onChangeText={onGuessChange}
        placeholder="e.g. x^2"
        placeholderTextColor="#4a5068"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        accessibilityLabel="Enter your function guess"
      />

      {/* Confidence selector */}
      <Text style={styles.confidenceLabel}>How confident are you?</Text>
      <View style={styles.confidenceRow}>
        {CONFIDENCE_OPTIONS.map((opt) => (
          <Pressable
            key={opt.label}
            onPress={() => onConfidenceChange(opt.value)}
            style={({ pressed }) => [
              styles.confidenceBtn,
              confidence === opt.value && styles.confidenceBtnSelected,
              pressed && styles.confidenceBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={opt.label}
            accessibilityState={{ selected: confidence === opt.value }}>
            <Text style={[
              styles.confidenceBtnText,
              confidence === opt.value && styles.confidenceBtnTextSelected,
            ]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Submit */}
      <Pressable
        onPress={onSubmit}
        disabled={!canSubmit}
        style={({ pressed }) => [
          styles.submitBtn,
          !canSubmit && styles.submitBtnDisabled,
          pressed && canSubmit && styles.submitBtnPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Submit your guess"
        accessibilityState={{ disabled: !canSubmit }}>
        <Text style={[styles.submitText, !canSubmit && styles.submitTextDisabled]}>
          Submit Guess
        </Text>
      </Pressable>
    </View>
  );
}

// ─── RewardPanel ──────────────────────────────────────────────────────────────

function RewardPanel({ reward, breakdown, onPlayAgain }) {
  const isCorrect  = breakdown.isExact;
  const isPartial  = !isCorrect && breakdown.isSameSuperclass;
  const rewardColor = isCorrect ? '#4fff91' : isPartial ? '#f0b429' : '#ff4f4f';

  return (
    <View style={styles.panel}>
      {/* Score */}
      <View style={styles.rewardHeader}>
        <Text style={[styles.rewardScore, { color: rewardColor }]}>{reward}%</Text>
        <Text style={styles.rewardTitle}>
          {isCorrect ? 'Correct!' : isPartial ? 'Close!' : 'Not quite'}
        </Text>
      </View>

      {/* Breakdown */}
      <View style={styles.breakdownRow}>
        <BreakdownItem
          label="Function class"
          value={breakdown.guessClass}
          correct={breakdown.isExact} />
        <BreakdownItem
          label="Actual"
          value={breakdown.trueClass}
          neutral />
      </View>

      <View style={styles.breakdownDetails}>
        <BreakdownStat
          label="Correctness"
          value={`+${Math.round(breakdown.correctness * 100)}%`}
          color="#4fff91" />
        {breakdown.timePenalty < 0 && (
          <BreakdownStat
            label="Slow response"
            value={`${Math.round(breakdown.timePenalty * 100)}%`}
            color="#ff4f4f" />
        )}
        {breakdown.confidenceBoost !== 0 && (
          <BreakdownStat
            label={breakdown.confidenceBoost > 0 ? 'Confidence bonus' : 'Overconfidence'}
            value={`${breakdown.confidenceBoost > 0 ? '+' : ''}${Math.round(breakdown.confidenceBoost * 100)}%`}
            color={breakdown.confidenceBoost > 0 ? '#4f9eff' : '#f0b429'} />
        )}
      </View>

      {/* Model note */}
      <Text style={styles.modelNote}>
        The haptic engine has updated its model based on your response.
      </Text>

      {/* Play again */}
      <Pressable
        onPress={onPlayAgain}
        style={({ pressed }) => [styles.playAgainBtn, pressed && styles.playAgainBtnPressed]}
        accessibilityRole="button"
        accessibilityLabel="Try this graph again">
        <Text style={styles.playAgainText}>Try Again</Text>
      </Pressable>
    </View>
  );
}

// ─── Small sub-components ─────────────────────────────────────────────────────

const StatBadge = ({ color, label, value }) => (
  <View style={styles.badge}>
    <View style={[styles.badgeDot, { backgroundColor: color }]} />
    <Text style={styles.badgeValue}>{value}</Text>
    <Text style={styles.badgeLabel}>{label}</Text>
  </View>
);

const BreakdownItem = ({ label, value, correct, neutral }) => (
  <View style={styles.breakdownItem}>
    <Text style={styles.breakdownItemLabel}>{label}</Text>
    <Text style={[
      styles.breakdownItemValue,
      correct  && { color: '#4fff91' },
      !neutral && !correct && { color: '#ff4f4f' },
    ]}>
      {value}
    </Text>
  </View>
);

const BreakdownStat = ({ label, value, color }) => (
  <View style={styles.breakdownStat}>
    <Text style={styles.breakdownStatLabel}>{label}</Text>
    <Text style={[styles.breakdownStatValue, { color }]}>{value}</Text>
  </View>
);

// ─── Styles ───────────────────────────────────────────────────────────────────

const C = {
  bg:         '#0f1117',
  card:       '#1a1d2e',
  border:     '#2e3248',
  text:       '#e8eaf6',
  dim:        '#9fa8c0',
  dimmer:     '#7a8099',
  accent:     '#4f9eff',
  green:      '#4fff91',
  red:        '#ff4f4f',
  yellow:     '#f0b429',
  inputBg:    '#12151f',
  disabled:   '#3a3f55',
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: C.bg,
  },
  container: {
    padding: 20,
    paddingTop: 48,
    gap: 20,
  },
  header: {
    gap: 4,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingRight: 12,
    marginBottom: 8,
  },
  backBtnPressed: {
    opacity: 0.5,
  },
  backText: {
    color: C.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: C.text,
  },
  subtitle: {
    fontSize: 15,
    color: C.dim,
    fontFamily: 'Menlo',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: C.card,
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  badge: {
    alignItems: 'center',
    gap: 4,
  },
  badgeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  badgeValue: {
    fontSize: 22,
    fontWeight: '800',
    color: C.text,
  },
  badgeLabel: {
    fontSize: 11,
    color: C.dimmer,
  },

  // ── Panels ──────────────────────────────────────────────────────────────────
  panel: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 14,
  },
  panelTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
  },
  panelSubtitle: {
    fontSize: 12,
    color: C.dim,
    lineHeight: 18,
  },

  // ── Input ────────────────────────────────────────────────────────────────────
  input: {
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 16,
    fontFamily: 'Menlo',
  },

  // ── Confidence ────────────────────────────────────────────────────────────────
  confidenceLabel: {
    fontSize: 12,
    color: C.dim,
    fontWeight: '600',
  },
  confidenceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  confidenceBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: C.border,
  },
  confidenceBtnSelected: {
    borderColor: C.accent,
    backgroundColor: C.accent + '22',
  },
  confidenceBtnPressed: {
    opacity: 0.7,
  },
  confidenceBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.dim,
  },
  confidenceBtnTextSelected: {
    color: C.accent,
  },

  // ── Submit ────────────────────────────────────────────────────────────────────
  submitBtn: {
    backgroundColor: C.green,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: C.disabled,
  },
  submitBtnPressed: {
    opacity: 0.8,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f1117',
  },
  submitTextDisabled: {
    color: '#6a7088',
  },

  // ── Reward panel ─────────────────────────────────────────────────────────────
  rewardHeader: {
    alignItems: 'center',
    gap: 4,
  },
  rewardScore: {
    fontSize: 48,
    fontWeight: '900',
  },
  rewardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: C.inputBg,
    borderRadius: 10,
    paddingVertical: 12,
  },
  breakdownItem: {
    alignItems: 'center',
    gap: 4,
  },
  breakdownItemLabel: {
    fontSize: 11,
    color: C.dimmer,
  },
  breakdownItemValue: {
    fontSize: 14,
    fontWeight: '700',
    color: C.dim,
  },
  breakdownDetails: {
    gap: 6,
  },
  breakdownStat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakdownStatLabel: {
    fontSize: 13,
    color: C.dim,
  },
  breakdownStatValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  modelNote: {
    fontSize: 11,
    color: C.dimmer,
    textAlign: 'center',
    lineHeight: 16,
  },
  playAgainBtn: {
    borderWidth: 1.5,
    borderColor: C.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  playAgainBtnPressed: {
    backgroundColor: C.accent + '22',
  },
  playAgainText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.accent,
  },
});

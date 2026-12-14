import {
  INITIAL_SIGNAL_CONFIG,
  type BarrierState,
  type ControlMode,
  type PredictionOutput,
  type SignalConfig,
  type SignalState,
} from './types';

const EPSILON = 1e-6;

export const DEFAULT_SIGNAL_CONFIG: SignalConfig = INITIAL_SIGNAL_CONFIG;

export function createInitialSignal(_config?: Partial<SignalConfig>): SignalState {
  return {
    leftTurnLamp: 'GREEN_FREE',
    straightLamp: 'GREEN',
    phaseElapsedSec: 0,
    phaseRemainingSec: 0,
    redTotalElapsedSec: 0,
    completedGreenCountdownSec: null,
    completedYellowSec: null,
    failsafeTriggered: false,
  };
}

function transitionToGreenFree(signal: SignalState, failsafeTriggered = false): SignalState {
  return {
    ...signal,
    leftTurnLamp: 'GREEN_FREE',
    straightLamp: 'GREEN',
    phaseElapsedSec: 0,
    phaseRemainingSec: 0,
    redTotalElapsedSec: 0,
    failsafeTriggered: signal.failsafeTriggered || failsafeTriggered,
  };
}

export function stepSignalController(
  signal: SignalState,
  prediction: PredictionOutput,
  barrier: BarrierState,
  dt: number,
  config: SignalConfig,
  mode: ControlMode,
): SignalState {
  if (mode === 'BASELINE') {
    return {
      ...signal,
      leftTurnLamp: 'GREEN_FREE',
      straightLamp: 'GREEN',
      phaseElapsedSec: signal.phaseElapsedSec + dt,
      phaseRemainingSec: 0,
      redTotalElapsedSec: 0,
    };
  }

  const triggerThresholdSec =
    config.greenCountdownSec + config.yellowSec + config.clearanceWindowSec;
  const isBarrierActive = barrier.phase === 'LOWERING' || barrier.phase === 'CLOSED';
  const shouldPreempt =
    (prediction.etaToGateStartSec !== null &&
      prediction.etaToGateStartSec <= triggerThresholdSec) ||
    isBarrierActive;

  switch (signal.leftTurnLamp) {
    case 'GREEN_FREE': {
      if (shouldPreempt) {
        return {
          ...signal,
          leftTurnLamp: 'GREEN_COUNTDOWN',
          straightLamp: 'GREEN',
          phaseElapsedSec: 0,
          phaseRemainingSec: config.greenCountdownSec,
          redTotalElapsedSec: 0,
          completedGreenCountdownSec: null,
          completedYellowSec: null,
          failsafeTriggered: false,
        };
      }
      return {
        ...signal,
        straightLamp: 'GREEN',
        phaseElapsedSec: signal.phaseElapsedSec + dt,
        phaseRemainingSec: 0,
      };
    }

    case 'GREEN_COUNTDOWN': {
      const nextElapsed = signal.phaseElapsedSec + dt;
      const nextRemaining = signal.phaseRemainingSec - dt;
      if (nextRemaining <= EPSILON) {
        return {
          ...signal,
          leftTurnLamp: 'YELLOW',
          straightLamp: 'GREEN',
          phaseElapsedSec: 0,
          phaseRemainingSec: config.yellowSec,
          completedGreenCountdownSec: nextElapsed,
        };
      }
      return {
        ...signal,
        straightLamp: 'GREEN',
        phaseElapsedSec: nextElapsed,
        phaseRemainingSec: Math.max(0, nextRemaining),
      };
    }

    case 'YELLOW': {
      const nextElapsed = signal.phaseElapsedSec + dt;
      const nextRemaining = signal.phaseRemainingSec - dt;
      if (nextRemaining <= EPSILON) {
        return {
          ...signal,
          leftTurnLamp: isBarrierActive ? 'RED_GATE_CLOSED' : 'RED_CLEARANCE',
          straightLamp: 'GREEN',
          phaseElapsedSec: 0,
          phaseRemainingSec: 0,
          redTotalElapsedSec: 0,
          completedYellowSec: nextElapsed,
        };
      }
      return {
        ...signal,
        straightLamp: 'GREEN',
        phaseElapsedSec: nextElapsed,
        phaseRemainingSec: Math.max(0, nextRemaining),
      };
    }

    case 'RED_CLEARANCE': {
      const nextElapsed = signal.phaseElapsedSec + dt;
      const nextRedTotal = signal.redTotalElapsedSec + dt;
      if (isBarrierActive) {
        return {
          ...signal,
          leftTurnLamp: 'RED_GATE_CLOSED',
          straightLamp: 'GREEN',
          phaseElapsedSec: 0,
          phaseRemainingSec: 0,
          redTotalElapsedSec: nextRedTotal,
        };
      }
      if (nextRedTotal >= config.maxRedHoldSec) {
        return transitionToGreenFree(signal, true);
      }
      if (!shouldPreempt && nextElapsed >= config.minRedAfterCancelSec - EPSILON) {
        return transitionToGreenFree(signal);
      }
      return {
        ...signal,
        straightLamp: 'GREEN',
        phaseElapsedSec: nextElapsed,
        redTotalElapsedSec: nextRedTotal,
      };
    }

    case 'RED_GATE_CLOSED': {
      const nextElapsed = signal.phaseElapsedSec + dt;
      const nextRedTotal = signal.redTotalElapsedSec + dt;
      if (barrier.phase === 'OPEN' && !shouldPreempt) {
        if (config.recoveryHoldSec <= 0) {
          return transitionToGreenFree(signal);
        }
        return {
          ...signal,
          leftTurnLamp: 'RED_RECOVERY',
          straightLamp: 'GREEN',
          phaseElapsedSec: 0,
          phaseRemainingSec: config.recoveryHoldSec,
          redTotalElapsedSec: nextRedTotal,
        };
      }
      if (nextRedTotal >= config.maxRedHoldSec) {
        if (barrier.phase === 'OPEN') {
          return transitionToGreenFree(signal, true);
        }
        return {
          ...signal,
          straightLamp: 'GREEN',
          phaseElapsedSec: nextElapsed,
          redTotalElapsedSec: nextRedTotal,
          failsafeTriggered: true,
        };
      }
      return {
        ...signal,
        straightLamp: 'GREEN',
        phaseElapsedSec: nextElapsed,
        redTotalElapsedSec: nextRedTotal,
      };
    }

    case 'RED_RECOVERY': {
      const nextElapsed = signal.phaseElapsedSec + dt;
      const nextRemaining = signal.phaseRemainingSec - dt;
      const nextRedTotal = signal.redTotalElapsedSec + dt;
      if (shouldPreempt) {
        return {
          ...signal,
          leftTurnLamp: isBarrierActive ? 'RED_GATE_CLOSED' : 'RED_CLEARANCE',
          straightLamp: 'GREEN',
          phaseElapsedSec: 0,
          phaseRemainingSec: 0,
          redTotalElapsedSec: nextRedTotal,
        };
      }
      if (nextRedTotal >= config.maxRedHoldSec) {
        return transitionToGreenFree(signal, true);
      }
      if (nextRemaining <= EPSILON) {
        return transitionToGreenFree(signal);
      }
      return {
        ...signal,
        straightLamp: 'GREEN',
        phaseElapsedSec: nextElapsed,
        phaseRemainingSec: Math.max(0, nextRemaining),
        redTotalElapsedSec: nextRedTotal,
      };
    }
  }
}

import type {
  BarrierState,
  PredictionOutput,
  PredictorConfig,
  ScenarioConfig,
  TrainState,
} from './types';

const SHUNTING_DECEL_MPS2 = 6;

export const DEFAULT_PREDICTOR_CONFIG: PredictorConfig = {
  sensorADistanceM: 1200,
  sensorBDistanceM: 1000,
  bellLeadSec: 30,
  gateStartLeadSec: 20,
  gateClosedLeadSec: 12,
  gateOpenClearDistanceM: 40,
  gateRaiseDurationSec: 5,
  shuntingStopTimeoutSec: 6,
};

export function createInitialTrain(scenario: ScenarioConfig): TrainState {
  return {
    distanceToCrossingM: scenario.trainStartDistanceM,
    speedMps: scenario.trainSpeedKmh / 3.6,
    trainLengthM: scenario.trainLengthM,
    sensorOnline: scenario.sensorOnline,
    shuntingPlan: scenario.shuntingPlan,
    stoppedOrReversingSec: 0,
    hasPassedCrossing: false,
    cancelledShunting: false,
    postClearElapsedSec: 0,
  };
}

function computeBarrierState(
  rawEtaSec: number | null,
  hasPassedCrossing: boolean,
  hasCleared: boolean,
  postClearElapsedSec: number,
  config: PredictorConfig,
): BarrierState {
  const bellFlashing =
    (rawEtaSec !== null && rawEtaSec <= config.bellLeadSec) ||
    (hasPassedCrossing && !hasCleared);

  if (hasPassedCrossing && hasCleared) {
    if (postClearElapsedSec < config.gateRaiseDurationSec) {
      const ratio = Math.max(0, 1 - postClearElapsedSec / config.gateRaiseDurationSec);
      return { phase: 'RAISING', closeRatio: ratio, bellFlashing: false };
    }
    return { phase: 'OPEN', closeRatio: 0, bellFlashing: false };
  }

  if (hasPassedCrossing) {
    return { phase: 'CLOSED', closeRatio: 1, bellFlashing: true };
  }

  if (rawEtaSec !== null) {
    if (rawEtaSec <= config.gateClosedLeadSec) {
      return { phase: 'CLOSED', closeRatio: 1, bellFlashing };
    }
    if (rawEtaSec <= config.gateStartLeadSec) {
      const span = Math.max(1e-6, config.gateStartLeadSec - config.gateClosedLeadSec);
      const ratio = Math.min(1, Math.max(0, (config.gateStartLeadSec - rawEtaSec) / span));
      return { phase: 'LOWERING', closeRatio: ratio, bellFlashing };
    }
  }

  return { phase: 'OPEN', closeRatio: 0, bellFlashing };
}

function computePrediction(
  train: TrainState,
  rawEtaSec: number | null,
  hasCleared: boolean,
  barrier: BarrierState,
  config: PredictorConfig,
): PredictionOutput {
  if (train.cancelledShunting) {
    return {
      source: train.sensorOnline ? 'UPSTREAM_SENSOR' : 'NONE',
      status: 'CANCELLED_SHUNTING',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    };
  }

  if (train.hasPassedCrossing && !hasCleared) {
    return {
      source: train.sensorOnline ? 'UPSTREAM_SENSOR' : 'LOCAL_BELL_FALLBACK',
      status: 'TRAIN_PASSING',
      etaToTrainSec: 0,
      etaToGateStartSec: 0,
    };
  }

  if (hasCleared) {
    return {
      source: train.sensorOnline ? 'UPSTREAM_SENSOR' : 'NONE',
      status: 'CLEAR',
      etaToTrainSec: null,
      etaToGateStartSec: null,
    };
  }

  if (train.sensorOnline) {
    if (train.distanceToCrossingM <= config.sensorADistanceM && rawEtaSec !== null) {
      const etaToGateStartSec = Math.max(0, rawEtaSec - config.gateStartLeadSec);
      const status =
        barrier.phase === 'LOWERING' || barrier.phase === 'CLOSED'
          ? 'GATE_CLOSING'
          : 'APPROACHING';
      return {
        source: 'UPSTREAM_SENSOR',
        status,
        etaToTrainSec: rawEtaSec,
        etaToGateStartSec,
      };
    }
    return { source: 'NONE', status: 'CLEAR', etaToTrainSec: null, etaToGateStartSec: null };
  }

  if (rawEtaSec !== null && rawEtaSec <= config.bellLeadSec) {
    return {
      source: 'LOCAL_BELL_FALLBACK',
      status: 'FALLBACK_LOCAL',
      etaToTrainSec: rawEtaSec,
      etaToGateStartSec: Math.max(0, rawEtaSec - config.gateStartLeadSec),
    };
  }

  return { source: 'NONE', status: 'CLEAR', etaToTrainSec: null, etaToGateStartSec: null };
}

export function stepTrainAndPredict(
  train: TrainState,
  dt: number,
  config: PredictorConfig,
): { readonly train: TrainState; readonly prediction: PredictionOutput; readonly barrier: BarrierState } {
  let nextSpeed = train.speedMps;
  if (
    train.shuntingPlan !== null &&
    (train.distanceToCrossingM <= train.shuntingPlan.stopAtDistanceM ||
      train.speedMps <= 0 ||
      train.stoppedOrReversingSec > 0)
  ) {
    nextSpeed = Math.max(
      train.shuntingPlan.reverseSpeedMps,
      train.speedMps - SHUNTING_DECEL_MPS2 * dt,
    );
  }

  const nextDistance = train.distanceToCrossingM - nextSpeed * dt;
  const nextHasPassed = train.hasPassedCrossing || nextDistance <= 0;

  let nextStoppedSec = train.stoppedOrReversingSec;
  if (!nextHasPassed && nextSpeed <= 0.5) {
    nextStoppedSec += dt;
  } else if (nextSpeed > 0.5) {
    nextStoppedSec = 0;
  }

  const nextCancelled =
    train.cancelledShunting || nextStoppedSec >= config.shuntingStopTimeoutSec;

  const clearThreshold = -train.trainLengthM - config.gateOpenClearDistanceM;
  const hasCleared = nextHasPassed && nextDistance <= clearThreshold;
  const nextPostClearElapsed = hasCleared ? (train.postClearElapsedSec ?? 0) + dt : 0;

  const nextTrain: TrainState = {
    ...train,
    distanceToCrossingM: nextDistance,
    speedMps: nextSpeed,
    stoppedOrReversingSec: nextStoppedSec,
    hasPassedCrossing: nextHasPassed,
    cancelledShunting: nextCancelled,
    postClearElapsedSec: nextPostClearElapsed,
  };

  const rawEtaSec =
    !nextCancelled && !nextHasPassed && nextSpeed > 0.5 && nextDistance > 0
      ? nextDistance / nextSpeed
      : null;

  const barrier = computeBarrierState(
    rawEtaSec,
    nextHasPassed,
    hasCleared,
    nextPostClearElapsed,
    config,
  );
  const prediction = computePrediction(nextTrain, rawEtaSec, hasCleared, barrier, config);

  return { train: nextTrain, prediction, barrier };
}

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREDICTOR_CONFIG,
  stepTrainAndPredict,
} from '../src/core/trainPredictor';
import type { TrainState } from '../src/core/types';

describe('trainPredictor', () => {
  it('computes dynamic T_ETA from actual speed after passing upstream sensors', () => {
    const train: TrainState = {
      distanceToCrossingM: 900,
      speedMps: 15, // 54 km/h -> 60s to crossing, 40s to gate start
      trainLengthM: 120,
      sensorOnline: true,
      shuntingPlan: null,
      stoppedOrReversingSec: 0,
      hasPassedCrossing: false,
      cancelledShunting: false,
    };
    const { prediction, barrier } = stepTrainAndPredict(train, 0.1, DEFAULT_PREDICTOR_CONFIG);
    expect(prediction.source).toBe('UPSTREAM_SENSOR');
    expect(prediction.status).toBe('APPROACHING');
    expect(prediction.etaToTrainSec).toBeCloseTo(59.9, 1);
    expect(prediction.etaToGateStartSec).toBeCloseTo(39.9, 1);
    expect(barrier.phase).toBe('OPEN');
  });

  it('cancels approach alert when shunting locomotive stops/reverses for >= shuntingStopTimeoutSec', () => {
    let train: TrainState = {
      distanceToCrossingM: 860,
      speedMps: 5.5,
      trainLengthM: 40,
      sensorOnline: true,
      shuntingPlan: { stopAtDistanceM: 850, reverseSpeedMps: -3 },
      stoppedOrReversingSec: 0,
      hasPassedCrossing: false,
      cancelledShunting: false,
    };
    let lastStatus = 'CLEAR';
    for (let i = 0; i < 120; i += 1) {
      const res = stepTrainAndPredict(train, 0.1, DEFAULT_PREDICTOR_CONFIG);
      train = res.train;
      lastStatus = res.prediction.status;
    }
    expect(lastStatus).toBe('CANCELLED_SHUNTING');
    expect(train.cancelledShunting).toBe(true);
  });

  it('falls back to local crossing bell at 30s lead when upstream sensor is offline', () => {
    const farTrain: TrainState = {
      distanceToCrossingM: 750, // 50s at 15 m/s -> outside 30s bell lead
      speedMps: 15,
      trainLengthM: 120,
      sensorOnline: false,
      shuntingPlan: null,
      stoppedOrReversingSec: 0,
      hasPassedCrossing: false,
      cancelledShunting: false,
    };
    const farRes = stepTrainAndPredict(farTrain, 0.1, DEFAULT_PREDICTOR_CONFIG);
    expect(farRes.prediction.source).toBe('NONE');
    expect(farRes.prediction.status).toBe('CLEAR');

    const nearTrain: TrainState = { ...farTrain, distanceToCrossingM: 420 }; // 28s <= 30s bell lead
    const nearRes = stepTrainAndPredict(nearTrain, 0.1, DEFAULT_PREDICTOR_CONFIG);
    expect(nearRes.prediction.source).toBe('LOCAL_BELL_FALLBACK');
    expect(nearRes.prediction.status).toBe('FALLBACK_LOCAL');
    expect(nearRes.barrier.bellFlashing).toBe(true);
  });
});

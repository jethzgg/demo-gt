import { createEmptyMetrics, updateMetrics } from './metrics';
import { getScenario } from './scenarios';
import { DEFAULT_SIGNAL_CONFIG } from './signalController';
import { createInitialWorld, stepWorld } from './simulationEngine';
import type {
  ComparisonState,
  RuntimeParams,
  ScenarioConfig,
  ScenarioId,
  WorldState,
} from './types';

function applyParamsToWorld(world: WorldState, params: RuntimeParams): WorldState {
  const nextSignalConfig = {
    ...world.signalConfig,
    clearanceWindowSec: params.clearanceWindowSec,
    recoveryHoldSec: params.recoveryHoldSec,
  };
  const nextTrainSpeedMps =
    world.train.shuntingPlan === null && world.train.speedMps > 0
      ? params.trainSpeedKmh / 3.6
      : world.train.speedMps;

  return {
    ...world,
    signalConfig: nextSignalConfig,
    train: {
      ...world.train,
      speedMps: nextTrainSpeedMps,
    },
  };
}

export function createComparison(
  scenarioId: ScenarioId,
  overrides?: Partial<RuntimeParams>,
): ComparisonState {
  const baseScenario = getScenario(scenarioId);
  const params: RuntimeParams = {
    trainSpeedKmh: overrides?.trainSpeedKmh ?? baseScenario.trainSpeedKmh,
    clearanceWindowSec:
      overrides?.clearanceWindowSec ?? DEFAULT_SIGNAL_CONFIG.clearanceWindowSec,
    recoveryHoldSec: overrides?.recoveryHoldSec ?? DEFAULT_SIGNAL_CONFIG.recoveryHoldSec,
  };

  const scenario: ScenarioConfig = {
    ...baseScenario,
    trainSpeedKmh: params.trainSpeedKmh,
  };
  const signalConfig = {
    ...DEFAULT_SIGNAL_CONFIG,
    clearanceWindowSec: params.clearanceWindowSec,
    recoveryHoldSec: params.recoveryHoldSec,
  };

  const baseline: WorldState = {
    ...createInitialWorld(scenario, 'BASELINE'),
    signalConfig,
  };
  const solution: WorldState = {
    ...createInitialWorld(scenario, 'SOLUTION'),
    signalConfig,
  };

  return {
    scenario,
    params,
    baseline,
    solution,
    baselineMetrics: createEmptyMetrics(),
    solutionMetrics: createEmptyMetrics(),
  };
}

export function updateComparisonParams(
  state: ComparisonState,
  overrides: Partial<RuntimeParams>,
): ComparisonState {
  const params: RuntimeParams = {
    ...state.params,
    ...overrides,
  };
  return {
    ...state,
    params,
    scenario: {
      ...state.scenario,
      trainSpeedKmh: params.trainSpeedKmh,
    },
    baseline: applyParamsToWorld(state.baseline, params),
    solution: applyParamsToWorld(state.solution, params),
  };
}

export function stepComparison(state: ComparisonState, dt: number): ComparisonState {
  const nextBaseline = stepWorld(state.baseline, dt);
  const nextSolution = stepWorld(state.solution, dt);

  return {
    ...state,
    baseline: nextBaseline,
    solution: nextSolution,
    baselineMetrics: updateMetrics(
      state.baselineMetrics,
      state.baseline,
      nextBaseline,
      dt,
    ),
    solutionMetrics: updateMetrics(
      state.solutionMetrics,
      state.solution,
      nextSolution,
      dt,
    ),
  };
}

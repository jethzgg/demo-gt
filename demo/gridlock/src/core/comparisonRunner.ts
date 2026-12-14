import { createInitialMetrics, updateMetrics } from './metrics';
import { getScenario } from './scenarios';
import { createInitialWorld, stepWorld } from './simulationEngine';
import type { ComparisonState, ScenarioId } from './types';

export function createComparison(scenarioId: ScenarioId = 'peak-corridor'): ComparisonState {
  const scenario = getScenario(scenarioId);
  return {
    scenario,
    baseline: createInitialWorld(scenario, 'BASELINE'),
    solution: createInitialWorld(scenario, 'SOLUTION'),
    baselineMetrics: createInitialMetrics(),
    solutionMetrics: createInitialMetrics(),
  };
}

export function stepComparison(state: ComparisonState, dt: number): ComparisonState {
  const nextBaseline = stepWorld(state.baseline, dt);
  const nextSolution = stepWorld(state.solution, dt);
  return {
    scenario: state.scenario,
    baseline: nextBaseline,
    solution: nextSolution,
    baselineMetrics: updateMetrics(state.baselineMetrics, state.baseline, nextBaseline, dt),
    solutionMetrics: updateMetrics(state.solutionMetrics, state.solution, nextSolution, dt),
  };
}

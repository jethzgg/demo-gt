import { DEFAULT_OCCUPANCY_CONFIG } from './occupancySensor';
import type {
  ControlMode,
  CorridorSignalState,
  IntersectionSignalState,
  OccupancyConfig,
  OccupancyReading,
  PendingSwitchReason,
  PhaseLampState,
  SignalAxis,
  SignalConfig,
} from './types';

const EPS = 1e-6;
const NODE_B_MIN_ADAPTIVE_CROSS_SEC = 14;
const NODE_B_EXTENDED_MAIN_SEC = 36;

export const DEFAULT_SIGNAL_CONFIG: SignalConfig = {
  greenCountdownSec: 8,
  yellowSec: 3,
  allRedSec: 2,
  redPreGreenCountdownSec: 8,
  minMainGreenSec: 12,
  maxMainGreenSec: 46,
  minCrossGreenSec: 12,
  maxCrossGreenSec: 42,
  baselineMainGreenSec: 45,
  baselineCrossGreenSec: 30,
  baselineBMainGreenSec: 28,
  baselineBCrossGreenSec: 40,
  bInitialRedHoldSec: 36,
};

function makeNodeState(
  mainActive: boolean,
  overrides: Partial<IntersectionSignalState> = {},
): IntersectionSignalState {
  return {
    mainLamp: mainActive ? 'GREEN_FREE' : 'RED',
    crossLamp: mainActive ? 'RED' : 'GREEN_FREE',
    phaseElapsedSec: 0,
    phaseRemainingSec: 0,
    allRedNextAxis: null,
    mainRedCountdownSec: null,
    crossRedCountdownSec: null,
    pendingSwitchReason: 'NONE',
    holdMainRedBySpillback: false,
    completedGreenCountdownSec: null,
    completedYellowSec: null,
    completedAllRedSec: null,
    failsafeFallbackActive: false,
    ...overrides,
  };
}

export function createInitialCorridorSignal(
  config: Partial<SignalConfig> = {},
): CorridorSignalState {
  void config;
  return {
    nodeA: makeNodeState(true),
    nodeB: makeNodeState(false),
  };
}

interface StepNodeContext {
  readonly nodeId: 'A' | 'B';
  readonly occupancy: OccupancyReading;
  readonly dt: number;
  readonly config: SignalConfig;
  readonly useAdaptive: boolean;
  readonly failsafeFallbackActive: boolean;
  readonly occupancyConfig: OccupancyConfig;
}

function clampRedCountdown(sec: number, maxSec: number): number {
  return Math.max(0, Math.min(maxSec, sec));
}

/**
 * Computes the synchronized opposite-axis red countdown (`8s -> 1s`) once
 * the active phase reaches the green tail (`<= triggerSec + 1e-6`).
 */
export function computeOppositeRedCountdown(
  activeLamp: PhaseLampState,
  phaseRemainingSec: number,
  config: SignalConfig,
): number | null {
  const triggerSec = config.redPreGreenCountdownSec - config.yellowSec - config.allRedSec;
  if (activeLamp === 'GREEN_COUNTDOWN') {
    if (phaseRemainingSec <= triggerSec + 1e-6) {
      return clampRedCountdown(
        phaseRemainingSec + config.yellowSec + config.allRedSec,
        config.redPreGreenCountdownSec,
      );
    }
    return null;
  }
  if (activeLamp === 'YELLOW') {
    return clampRedCountdown(phaseRemainingSec + config.allRedSec, config.redPreGreenCountdownSec);
  }
  return null;
}

function oppositeRedFields(
  nextAxis: SignalAxis,
  redSec: number | null,
): Pick<IntersectionSignalState, 'mainRedCountdownSec' | 'crossRedCountdownSec'> {
  return {
    mainRedCountdownSec: nextAxis === 'MAIN' ? redSec : null,
    crossRedCountdownSec: nextAxis === 'CROSS' ? redSec : null,
  };
}

function computeHoldMainRed(mainHeldRed: boolean, ctx: StepNodeContext): boolean {
  return (
    ctx.nodeId === 'A' &&
    ctx.useAdaptive &&
    mainHeldRed &&
    ctx.occupancy.normalizedPressure > ctx.occupancyConfig.releasePressure
  );
}

function withActiveLamp(
  state: IntersectionSignalState,
  activeAxis: SignalAxis,
  lamp: PhaseLampState,
  ctx: StepNodeContext,
  patch: Partial<IntersectionSignalState> = {},
): IntersectionSignalState {
  return {
    ...state,
    mainLamp: activeAxis === 'MAIN' ? lamp : 'RED',
    crossLamp: activeAxis === 'CROSS' ? lamp : 'RED',
    phaseElapsedSec: state.phaseElapsedSec + ctx.dt,
    allRedNextAxis: null,
    holdMainRedBySpillback: computeHoldMainRed(activeAxis === 'CROSS', ctx),
    failsafeFallbackActive: ctx.failsafeFallbackActive,
    ...patch,
  };
}

function buildAllRedState(
  state: IntersectionSignalState,
  nextAxis: SignalAxis,
  remainingSec: number,
  completedYellowSec: number | null,
  ctx: StepNodeContext,
): IntersectionSignalState {
  const redSec = clampRedCountdown(remainingSec, ctx.config.redPreGreenCountdownSec);
  return {
    ...state,
    mainLamp: 'RED',
    crossLamp: 'RED',
    phaseElapsedSec: state.phaseElapsedSec + ctx.dt,
    phaseRemainingSec: remainingSec,
    allRedNextAxis: nextAxis,
    ...oppositeRedFields(nextAxis, redSec),
    holdMainRedBySpillback: computeHoldMainRed(nextAxis === 'CROSS', ctx),
    completedYellowSec,
    failsafeFallbackActive: ctx.failsafeFallbackActive,
  };
}

function finishTransitionToNextAxis(
  state: IntersectionSignalState,
  nextAxis: SignalAxis,
  completedYellowSec: number | null,
  completedAllRedSec: number,
  ctx: StepNodeContext,
): IntersectionSignalState {
  const nextMainActive = nextAxis === 'MAIN';
  return makeNodeState(nextMainActive, {
    holdMainRedBySpillback: computeHoldMainRed(!nextMainActive, ctx),
    completedGreenCountdownSec: state.completedGreenCountdownSec,
    completedYellowSec,
    completedAllRedSec,
    failsafeFallbackActive: ctx.failsafeFallbackActive,
  });
}

function getNodeASwitchReason(
  activeAxis: SignalAxis,
  elapsedSec: number,
  ctx: StepNodeContext,
): PendingSwitchReason | null {
  const { config, occupancy, occupancyConfig, useAdaptive } = ctx;
  const transitionSec = config.greenCountdownSec + config.yellowSec;

  if (!useAdaptive) {
    const fixedGreenSec =
      activeAxis === 'MAIN' ? config.baselineMainGreenSec : config.baselineCrossGreenSec;
    return elapsedSec >= fixedGreenSec - transitionSec - EPS ? 'FIXED_CYCLE' : null;
  }

  if (activeAxis === 'MAIN') {
    if (elapsedSec >= config.maxMainGreenSec - transitionSec - EPS) return 'MAX_GREEN';
    if (
      elapsedSec >= config.minMainGreenSec - EPS &&
      occupancy.normalizedPressure >= occupancyConfig.triggerPressure
    ) {
      return 'PWBP_SPILLBACK';
    }
    return null;
  }

  if (elapsedSec >= config.maxCrossGreenSec - transitionSec - EPS) return 'MAX_GREEN';
  const spillbackStillHigh = occupancy.normalizedPressure > occupancyConfig.releasePressure;
  if (elapsedSec >= config.minCrossGreenSec - EPS && !spillbackStillHigh) {
    return 'PWBP_DISCHARGE';
  }
  return null;
}

function getNodeBSwitchReason(
  activeAxis: SignalAxis,
  elapsedSec: number,
  state: IntersectionSignalState,
  ctx: StepNodeContext,
): PendingSwitchReason | null {
  const { config, occupancy, occupancyConfig, useAdaptive } = ctx;
  const transitionSec = config.greenCountdownSec + config.yellowSec;

  if (activeAxis === 'MAIN') {
    const maxMainGreen = useAdaptive
      ? occupancy.normalizedPressure >= occupancyConfig.releasePressure
        ? NODE_B_EXTENDED_MAIN_SEC
        : config.baselineBMainGreenSec
      : config.baselineBMainGreenSec;
    if (elapsedSec >= maxMainGreen - transitionSec - EPS) {
      return useAdaptive ? 'PWBP_DISCHARGE' : 'FIXED_CYCLE';
    }
    return null;
  }

  const fixedCrossSec =
    state.completedYellowSec === null ? config.bInitialRedHoldSec : config.baselineBCrossGreenSec;
  if (elapsedSec >= fixedCrossSec - transitionSec - EPS) return 'FIXED_CYCLE';

  if (
    useAdaptive &&
    elapsedSec >= NODE_B_MIN_ADAPTIVE_CROSS_SEC - EPS &&
    occupancy.normalizedPressure >= occupancyConfig.downstreamDischargeTrigger
  ) {
    return 'PWBP_DISCHARGE';
  }
  return null;
}

function stepAllRedPhase(
  state: IntersectionSignalState,
  nextAxis: SignalAxis,
  ctx: StepNodeContext,
): IntersectionSignalState {
  const nextRemaining = state.phaseRemainingSec - ctx.dt;
  if (nextRemaining <= EPS) {
    const observedAllRed = ctx.config.allRedSec + Math.max(0, -nextRemaining);
    return finishTransitionToNextAxis(
      state,
      nextAxis,
      state.completedYellowSec,
      observedAllRed,
      ctx,
    );
  }
  return buildAllRedState(state, nextAxis, nextRemaining, state.completedYellowSec, ctx);
}

function stepGreenFreePhase(
  state: IntersectionSignalState,
  activeAxis: SignalAxis,
  ctx: StepNodeContext,
): IntersectionSignalState {
  const nextElapsed = state.phaseElapsedSec + ctx.dt;
  const switchReason =
    ctx.nodeId === 'A'
      ? getNodeASwitchReason(activeAxis, nextElapsed, ctx)
      : getNodeBSwitchReason(activeAxis, nextElapsed, state, ctx);

  if (switchReason !== null) {
    const oppositeAxis: SignalAxis = activeAxis === 'MAIN' ? 'CROSS' : 'MAIN';
    const redSec = computeOppositeRedCountdown(
      'GREEN_COUNTDOWN',
      ctx.config.greenCountdownSec,
      ctx.config,
    );
    return withActiveLamp(state, activeAxis, 'GREEN_COUNTDOWN', ctx, {
      phaseRemainingSec: ctx.config.greenCountdownSec,
      pendingSwitchReason: switchReason,
      ...oppositeRedFields(oppositeAxis, redSec),
    });
  }
  return withActiveLamp(state, activeAxis, 'GREEN_FREE', ctx, {
    mainRedCountdownSec: null,
    crossRedCountdownSec: null,
  });
}

function stepGreenCountdownPhase(
  state: IntersectionSignalState,
  activeAxis: SignalAxis,
  ctx: StepNodeContext,
): IntersectionSignalState {
  const nextRemaining = state.phaseRemainingSec - ctx.dt;
  const oppositeAxis: SignalAxis = activeAxis === 'MAIN' ? 'CROSS' : 'MAIN';
  if (nextRemaining <= EPS) {
    const observedGreen = ctx.config.greenCountdownSec + Math.max(0, -nextRemaining);
    const yellowRemaining = ctx.config.yellowSec;
    const redSec = computeOppositeRedCountdown('YELLOW', yellowRemaining, ctx.config);
    return withActiveLamp(state, activeAxis, 'YELLOW', ctx, {
      phaseRemainingSec: yellowRemaining,
      completedGreenCountdownSec: observedGreen,
      ...oppositeRedFields(oppositeAxis, redSec),
    });
  }
  const redSec = computeOppositeRedCountdown('GREEN_COUNTDOWN', nextRemaining, ctx.config);
  return withActiveLamp(state, activeAxis, 'GREEN_COUNTDOWN', ctx, {
    phaseRemainingSec: nextRemaining,
    ...oppositeRedFields(oppositeAxis, redSec),
  });
}

function stepYellowPhase(
  state: IntersectionSignalState,
  activeAxis: SignalAxis,
  ctx: StepNodeContext,
): IntersectionSignalState {
  const nextRemaining = state.phaseRemainingSec - ctx.dt;
  const nextAxis: SignalAxis = activeAxis === 'MAIN' ? 'CROSS' : 'MAIN';
  if (nextRemaining <= EPS) {
    const observedYellow = ctx.config.yellowSec + Math.max(0, -nextRemaining);
    if (ctx.config.allRedSec > EPS) {
      return buildAllRedState(state, nextAxis, ctx.config.allRedSec, observedYellow, ctx);
    }
    return finishTransitionToNextAxis(state, nextAxis, observedYellow, 0, ctx);
  }
  const redSec = computeOppositeRedCountdown('YELLOW', nextRemaining, ctx.config);
  return withActiveLamp(state, activeAxis, 'YELLOW', ctx, {
    phaseRemainingSec: nextRemaining,
    ...oppositeRedFields(nextAxis, redSec),
  });
}

function stepSingleNode(
  nodeId: 'A' | 'B',
  state: IntersectionSignalState,
  occupancy: OccupancyReading,
  dt: number,
  config: SignalConfig,
  mode: ControlMode,
  occupancyConfig: OccupancyConfig,
): IntersectionSignalState {
  const ctx: StepNodeContext = {
    nodeId,
    occupancy,
    dt,
    config,
    useAdaptive: mode === 'SOLUTION' && occupancy.cameraOnline,
    failsafeFallbackActive: mode === 'SOLUTION' && !occupancy.cameraOnline,
    occupancyConfig,
  };
  if (state.allRedNextAxis !== null) {
    return stepAllRedPhase(state, state.allRedNextAxis, ctx);
  }
  const activeAxis: SignalAxis = state.mainLamp !== 'RED' ? 'MAIN' : 'CROSS';
  const activeLamp = activeAxis === 'MAIN' ? state.mainLamp : state.crossLamp;
  if (activeLamp === 'GREEN_FREE') return stepGreenFreePhase(state, activeAxis, ctx);
  if (activeLamp === 'GREEN_COUNTDOWN') return stepGreenCountdownPhase(state, activeAxis, ctx);
  return stepYellowPhase(state, activeAxis, ctx);
}

export function stepCorridorSignal(
  signal: CorridorSignalState,
  occupancy: OccupancyReading,
  dt: number,
  config: SignalConfig = DEFAULT_SIGNAL_CONFIG,
  mode: ControlMode = 'SOLUTION',
  occupancyConfig: OccupancyConfig = DEFAULT_OCCUPANCY_CONFIG,
): CorridorSignalState {
  return {
    nodeA: stepSingleNode('A', signal.nodeA, occupancy, dt, config, mode, occupancyConfig),
    nodeB: stepSingleNode('B', signal.nodeB, occupancy, dt, config, mode, occupancyConfig),
  };
}

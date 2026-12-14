import { WORLD_GEOMETRY } from './geometry';
import type { Vehicle, WorldMetrics, WorldState } from './types';

function minNullable(current: number | null, observed: number | null): number | null {
  if (observed === null) return current;
  return current === null ? observed : Math.min(current, observed);
}

function computePercentile95(samples: readonly number[]): number {
  if (samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor(0.95 * (sorted.length - 1)));
  return sorted[index] ?? 0;
}

function isCrossAStream(v: Vehicle): boolean {
  return v.stream === 'A_CROSS_SB' || v.stream === 'A_CROSS_NB';
}

function hasClearedBoxA(prev: Vehicle | undefined, next: Vehicle): boolean {
  if (!prev) return false;
  if (next.stream === 'A_CROSS_SB') {
    return prev.y <= WORLD_GEOMETRY.mainRoadMaxY && next.y > WORLD_GEOMETRY.mainRoadMaxY;
  }
  if (next.stream === 'A_CROSS_NB') {
    return prev.y >= WORLD_GEOMETRY.mainRoadMinY && next.y < WORLD_GEOMETRY.mainRoadMinY;
  }
  return false;
}

export function createInitialMetrics(): WorldMetrics {
  return {
    gridlockSec: 0,
    peakVehiclesTrappedInBoxA: 0,
    currentVehiclesInBoxA: 0,
    p95QueueLengthM: 0,
    queueSamplesM: [],
    peakOccupancyPct: 0,
    crossAThroughput: 0,
    crossAStoppedVehicles: 0,
    avgDelaySec: 0,
    completedVehicles: 0,
    minGreenCountdownObservedSec: null,
    minYellowObservedSec: null,
    minAllRedObservedSec: null,
  };
}

function computeBoxAMetrics(
  metrics: WorldMetrics,
  nextWorld: WorldState,
  dt: number,
): Pick<WorldMetrics, 'gridlockSec' | 'peakVehiclesTrappedInBoxA' | 'currentVehiclesInBoxA'> {
  const trappedCount = nextWorld.vehicles.filter(
    (v) => v.stream === 'MAIN_EB' && v.blockedInBoxA,
  ).length;
  const isCrossPhase = nextWorld.signal.nodeA.crossLamp !== 'RED';
  const currentVehiclesInBoxA = isCrossPhase ? trappedCount : 0;
  const peakVehiclesTrappedInBoxA = Math.max(
    metrics.peakVehiclesTrappedInBoxA,
    currentVehiclesInBoxA,
  );
  const gridlockNow =
    (nextWorld.signal.nodeA.crossLamp === 'GREEN_FREE' ||
      nextWorld.signal.nodeA.crossLamp === 'GREEN_COUNTDOWN') &&
    trappedCount > 0;
  const gridlockSec = gridlockNow ? metrics.gridlockSec + dt : metrics.gridlockSec;

  return { gridlockSec, peakVehiclesTrappedInBoxA, currentVehiclesInBoxA };
}

function computeQueueMetrics(
  metrics: WorldMetrics,
  prevWorld: WorldState,
  nextWorld: WorldState,
): Pick<WorldMetrics, 'p95QueueLengthM' | 'queueSamplesM' | 'peakOccupancyPct'> {
  const crossedHalfSec =
    Math.floor(nextWorld.timeSec * 2 + 1e-6) > Math.floor(prevWorld.timeSec * 2 + 1e-6);
  const queueSamplesM = crossedHalfSec
    ? [...metrics.queueSamplesM, nextWorld.occupancy.queueLengthM]
    : metrics.queueSamplesM;
  const p95QueueLengthM = crossedHalfSec
    ? computePercentile95(queueSamplesM)
    : queueSamplesM.length > 0
      ? metrics.p95QueueLengthM
      : nextWorld.occupancy.queueLengthM;
  const peakOccupancyPct = Math.max(
    metrics.peakOccupancyPct,
    nextWorld.occupancy.normalizedPressure * 100,
  );

  return { p95QueueLengthM, queueSamplesM, peakOccupancyPct };
}

function computeCrossAndDelayMetrics(
  metrics: WorldMetrics,
  prevWorld: WorldState,
  nextWorld: WorldState,
): Pick<
  WorldMetrics,
  'crossAThroughput' | 'crossAStoppedVehicles' | 'avgDelaySec' | 'completedVehicles'
> {
  const prevById = new Map<string, Vehicle>();
  for (const v of prevWorld.vehicles) {
    prevById.set(v.id, v);
  }
  const nextIds = new Set<string>();
  for (const v of nextWorld.vehicles) {
    nextIds.add(v.id);
  }

  let crossAThroughputDelta = 0;
  let crossAStoppedDelta = 0;
  for (const nextV of nextWorld.vehicles) {
    if (!isCrossAStream(nextV)) continue;
    const prevV = prevById.get(nextV.id);
    if (hasClearedBoxA(prevV, nextV)) crossAThroughputDelta += 1;
    if (nextV.hasStopped && (!prevV || !prevV.hasStopped)) crossAStoppedDelta += 1;
  }

  let exitedCount = 0;
  let exitedWaitSum = 0;
  for (const prevV of prevWorld.vehicles) {
    if (!nextIds.has(prevV.id)) {
      exitedCount += 1;
      exitedWaitSum += prevV.waitedSec;
    }
  }
  const completedVehicles = metrics.completedVehicles + exitedCount;
  const totalDelay = metrics.avgDelaySec * metrics.completedVehicles + exitedWaitSum;
  const avgDelaySec = completedVehicles > 0 ? totalDelay / completedVehicles : 0;

  return {
    crossAThroughput: metrics.crossAThroughput + crossAThroughputDelta,
    crossAStoppedVehicles: metrics.crossAStoppedVehicles + crossAStoppedDelta,
    avgDelaySec,
    completedVehicles,
  };
}

function computeSignalObservedMetrics(
  metrics: WorldMetrics,
  prevWorld: WorldState,
  nextWorld: WorldState,
): Pick<
  WorldMetrics,
  'minGreenCountdownObservedSec' | 'minYellowObservedSec' | 'minAllRedObservedSec'
> {
  const prevA = prevWorld.signal.nodeA;
  const nextA = nextWorld.signal.nodeA;
  const greenCdFinished =
    (prevA.mainLamp === 'GREEN_COUNTDOWN' && nextA.mainLamp !== 'GREEN_COUNTDOWN') ||
    (prevA.crossLamp === 'GREEN_COUNTDOWN' && nextA.crossLamp !== 'GREEN_COUNTDOWN');
  const yellowFinished =
    (prevA.mainLamp === 'YELLOW' && nextA.mainLamp !== 'YELLOW') ||
    (prevA.crossLamp === 'YELLOW' && nextA.crossLamp !== 'YELLOW');
  const allRedFinished = prevA.allRedNextAxis !== null && nextA.allRedNextAxis === null;

  return {
    minGreenCountdownObservedSec: minNullable(
      metrics.minGreenCountdownObservedSec,
      greenCdFinished ? nextA.completedGreenCountdownSec : null,
    ),
    minYellowObservedSec: minNullable(
      metrics.minYellowObservedSec,
      yellowFinished ? nextA.completedYellowSec : null,
    ),
    minAllRedObservedSec: minNullable(
      metrics.minAllRedObservedSec,
      allRedFinished ? nextA.completedAllRedSec : null,
    ),
  };
}

export function updateMetrics(
  metrics: WorldMetrics,
  prevWorld: WorldState,
  nextWorld: WorldState,
  dt: number,
): WorldMetrics {
  return {
    ...computeBoxAMetrics(metrics, nextWorld, dt),
    ...computeQueueMetrics(metrics, prevWorld, nextWorld),
    ...computeCrossAndDelayMetrics(metrics, prevWorld, nextWorld),
    ...computeSignalObservedMetrics(metrics, prevWorld, nextWorld),
  };
}

import {
  isVehicleBlockingOpposite,
  isVehicleInBufferZone,
  isVehicleInTrackZone,
} from './geometry';
import type { WorldMetrics, WorldState } from './types';

function mergeUniqueIds(
  existing: readonly string[],
  candidates: readonly string[],
): readonly string[] {
  if (candidates.length === 0) {
    return existing;
  }
  const seen = new Set(existing);
  let changed = false;
  for (const id of candidates) {
    if (!seen.has(id)) {
      seen.add(id);
      changed = true;
    }
  }
  return changed ? Array.from(seen) : existing;
}

function minNullable(current: number | null, observed: number | null): number | null {
  if (observed === null) {
    return current;
  }
  if (current === null) {
    return observed;
  }
  return Math.min(current, observed);
}

export function createEmptyMetrics(): WorldMetrics {
  return {
    vehiclesInTrackZoneAtGateClose: 0,
    vehiclesInBufferAtGateClose: 0,
    vehiclesInTrapZoneAtGateClose: 0,
    oppositeBlockedSec: 0,
    oppositeStoppedVehicles: 0,
    oppositeStoppedVehicleIds: [],
    leftTurnAvgDelaySec: 0,
    leftTurnTotalWaitSec: 0,
    leftTurnTrackedIds: [],
    minGreenCountdownObservedSec: null,
    minYellowObservedSec: null,
    usedLocalFallback: false,
    gateCloseCount: 0,
  };
}

export function updateMetrics(
  metrics: WorldMetrics,
  prev: WorldState,
  next: WorldState,
  dt: number,
): WorldMetrics {
  const enteredLowering =
    prev.barrier.phase !== 'LOWERING' && next.barrier.phase === 'LOWERING';
  const enteredClosed =
    prev.barrier.phase !== 'CLOSED' && next.barrier.phase === 'CLOSED';

  let vehiclesInTrackZoneAtGateClose = metrics.vehiclesInTrackZoneAtGateClose;
  let vehiclesInBufferAtGateClose = metrics.vehiclesInBufferAtGateClose;
  let vehiclesInTrapZoneAtGateClose = metrics.vehiclesInTrapZoneAtGateClose;
  let gateCloseCount = metrics.gateCloseCount;

  if (enteredLowering || enteredClosed) {
    const trackCount = next.vehicles.filter(isVehicleInTrackZone).length;
    const bufferCount = next.vehicles.filter(isVehicleInBufferZone).length;
    const trapCount = next.vehicles.filter(
      (v) => isVehicleInTrackZone(v) || isVehicleInBufferZone(v),
    ).length;
    vehiclesInTrackZoneAtGateClose = Math.max(vehiclesInTrackZoneAtGateClose, trackCount);
    vehiclesInBufferAtGateClose = Math.max(vehiclesInBufferAtGateClose, bufferCount);
    vehiclesInTrapZoneAtGateClose = Math.max(vehiclesInTrapZoneAtGateClose, trapCount);
    if (enteredLowering || (enteredClosed && prev.barrier.phase === 'OPEN')) {
      gateCloseCount += 1;
    }
  }

  const oppositeBlockedNow = next.vehicles.some(isVehicleBlockingOpposite);
  const oppositeBlockedSec = oppositeBlockedNow
    ? metrics.oppositeBlockedSec + dt
    : metrics.oppositeBlockedSec;

  const stoppedSbIds = next.vehicles
    .filter((v) => v.stream === 'SB_STRAIGHT' && v.hasStopped)
    .map((v) => v.id);
  const oppositeStoppedVehicleIds = mergeUniqueIds(
    metrics.oppositeStoppedVehicleIds,
    stoppedSbIds,
  );

  const nbLeftVehicles = next.vehicles.filter((v) => v.stream === 'NB_LEFT');
  const leftTurnTrackedIds = mergeUniqueIds(
    metrics.leftTurnTrackedIds,
    nbLeftVehicles.map((v) => v.id),
  );
  const waitingNbLeftCount = nbLeftVehicles.filter((v) => v.speedMps < 0.5).length;
  const leftTurnTotalWaitSec = metrics.leftTurnTotalWaitSec + waitingNbLeftCount * dt;
  const leftTurnAvgDelaySec =
    leftTurnTrackedIds.length > 0 ? leftTurnTotalWaitSec / leftTurnTrackedIds.length : 0;

  let greenCdCompleted: number | null = null;
  if (
    prev.signal.leftTurnLamp === 'GREEN_COUNTDOWN' &&
    next.signal.leftTurnLamp !== 'GREEN_COUNTDOWN'
  ) {
    greenCdCompleted =
      next.signal.completedGreenCountdownSec ?? prev.signal.phaseElapsedSec + dt;
  }

  let yellowCompleted: number | null = null;
  if (prev.signal.leftTurnLamp === 'YELLOW' && next.signal.leftTurnLamp !== 'YELLOW') {
    yellowCompleted = next.signal.completedYellowSec ?? prev.signal.phaseElapsedSec + dt;
  }

  return {
    vehiclesInTrackZoneAtGateClose,
    vehiclesInBufferAtGateClose,
    vehiclesInTrapZoneAtGateClose,
    oppositeBlockedSec,
    oppositeStoppedVehicles: oppositeStoppedVehicleIds.length,
    oppositeStoppedVehicleIds,
    leftTurnAvgDelaySec,
    leftTurnTotalWaitSec,
    leftTurnTrackedIds,
    minGreenCountdownObservedSec: minNullable(
      metrics.minGreenCountdownObservedSec,
      greenCdCompleted,
    ),
    minYellowObservedSec: minNullable(metrics.minYellowObservedSec, yellowCompleted),
    usedLocalFallback:
      metrics.usedLocalFallback || next.prediction.source === 'LOCAL_BELL_FALLBACK',
    gateCloseCount,
  };
}

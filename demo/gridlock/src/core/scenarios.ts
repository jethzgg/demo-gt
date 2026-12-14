import type { ScenarioConfig, ScenarioId, SpawnEvent, VehicleKind } from './types';

function buildPeakCorridorSchedule(
  peakEndSec = 53.0,
  recoveryStartSec = 50.0,
  endSec = 99.0,
): readonly SpawnEvent[] {
  const events: SpawnEvent[] = [];

  // Peak MAIN_EB wave: ~64% motorbike, ~29% car, ~7% bus
  const peakPattern: readonly { readonly kind: VehicleKind; readonly lane: number }[] = [
    { kind: 'motorbike', lane: 0 },
    { kind: 'car', lane: 2 },
    { kind: 'motorbike', lane: 0 },
    { kind: 'motorbike', lane: 1 },
    { kind: 'car', lane: 1 },
    { kind: 'motorbike', lane: 0 },
    { kind: 'bus', lane: 1 },
    { kind: 'motorbike', lane: 2 },
    { kind: 'car', lane: 2 },
    { kind: 'motorbike', lane: 0 },
    { kind: 'motorbike', lane: 1 },
    { kind: 'car', lane: 1 },
    { kind: 'motorbike', lane: 0 },
    { kind: 'motorbike', lane: 2 },
  ];

  let idx = 0;
  for (let t = 0.2; t <= peakEndSec + 1e-6; t += 0.2) {
    const slot = peakPattern[idx % peakPattern.length]!;
    events.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'MAIN_EB',
      kind: slot.kind,
      laneIndex: slot.lane,
    });
    idx += 1;
  }

  // Recovery MAIN_EB flow
  for (let t = recoveryStartSec; t <= endSec + 1e-6; t += 1.6) {
    const slot = peakPattern[idx % peakPattern.length]!;
    events.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'MAIN_EB',
      kind: slot.kind === 'bus' ? 'car' : slot.kind,
      laneIndex: slot.lane,
    });
    idx += 1;
  }

  // Cross Street A (steady flow exposing BASELINE gridlock vs SOLUTION clearance)
  let crossAIdx = 0;
  for (let t = 1.0; t <= endSec + 1e-6; t += 2.2) {
    const lane = crossAIdx % 2;
    events.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'A_CROSS_SB',
      kind: crossAIdx % 3 === 0 ? 'car' : 'motorbike',
      laneIndex: lane,
    });
    events.push({
      timeSec: Number((t + 0.6).toFixed(2)),
      stream: 'A_CROSS_NB',
      kind: crossAIdx % 4 === 0 ? 'car' : 'motorbike',
      laneIndex: (crossAIdx + 1) % 2,
    });
    crossAIdx += 1;
  }

  // Opposing MAIN_WB and Cross Street B background urban flow
  let bgIdx = 0;
  for (let t = 1.2; t <= endSec - 1.0 + 1e-6; t += 2.4) {
    events.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'MAIN_WB',
      kind: bgIdx % 5 === 0 ? 'bus' : bgIdx % 2 === 0 ? 'car' : 'motorbike',
      laneIndex: bgIdx % 2,
    });
    events.push({
      timeSec: Number((t + 0.4).toFixed(2)),
      stream: 'B_CROSS_SB',
      kind: bgIdx % 2 === 0 ? 'car' : 'motorbike',
      laneIndex: bgIdx % 2,
    });
    events.push({
      timeSec: Number((t + 1.1).toFixed(2)),
      stream: 'B_CROSS_NB',
      kind: bgIdx % 3 === 0 ? 'car' : 'motorbike',
      laneIndex: (bgIdx + 1) % 2,
    });
    bgIdx += 1;
  }

  return events.sort((a, b) => a.timeSec - b.timeSec);
}

const PEAK_SPAWN_SCHEDULE = buildPeakCorridorSchedule();

export const PEAK_CORRIDOR_SCENARIO: ScenarioConfig = {
  id: 'peak-corridor',
  durationSec: 105,
  cameraOnline: true,
  spawnSchedule: PEAK_SPAWN_SCHEDULE,
};

export const CAMERA_OFFLINE_SCENARIO: ScenarioConfig = {
  id: 'camera-offline',
  durationSec: 105,
  cameraOnline: false,
  spawnSchedule: PEAK_SPAWN_SCHEDULE,
};

export const HEAVY_SURGE_SCENARIO: ScenarioConfig = {
  id: 'heavy-surge',
  durationSec: 120,
  cameraOnline: true,
  spawnSchedule: buildPeakCorridorSchedule(75.0, 76.0, 114.0),
};

export const SCENARIOS: readonly ScenarioConfig[] = [
  PEAK_CORRIDOR_SCENARIO,
  CAMERA_OFFLINE_SCENARIO,
  HEAVY_SURGE_SCENARIO,
];

export function getScenario(id: ScenarioId = 'peak-corridor'): ScenarioConfig {
  return SCENARIOS.find((scenario) => scenario.id === id) ?? PEAK_CORRIDOR_SCENARIO;
}

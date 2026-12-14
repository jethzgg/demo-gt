import { describe, expect, it } from 'vitest';
import { measureCorridorOccupancy } from '../src/core/occupancySensor';
import { getScenario } from '../src/core/scenarios';
import { createInitialWorld } from '../src/core/simulationEngine';
import type { WorldState } from '../src/core/types';
import { describePhase } from '../src/ui/phaseNarrator';

describe('gridlock 5-step phaseNarrator', () => {
  it('maps SOLUTION corridor states accurately across all 5 steps without place names', () => {
    const base = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');

    const step0 = describePhase(base);
    expect(step0.phaseIndex).toBe(0);
    expect(step0.badge).toContain('LƯU THÔNG');

    const risingWave: WorldState = {
      ...base,
      occupancy: {
        ...measureCorridorOccupancy([], true),
        normalizedPressure: 0.25,
        cameraAExitOccupancy: 0.12,
        queueLengthM: 45,
      },
    };
    const step1 = describePhase(risingWave);
    expect(step1.phaseIndex).toBe(1);
    expect(step1.badge).toContain('SÓNG DÂNG NGƯỢC');

    const countdownState: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: { ...base.signal.nodeA, mainLamp: 'GREEN_COUNTDOWN', phaseRemainingSec: 5.2 },
      },
    };
    const step2 = describePhase(countdownState);
    expect(step2.phaseIndex).toBe(2);
    expect(step2.badge).toContain('8S XANH');

    const redCleanState: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: { ...base.signal.nodeA, mainLamp: 'RED', crossLamp: 'GREEN_FREE' },
      },
    };
    const step3 = describePhase(redCleanState);
    expect(step3.phaseIndex).toBe(3);
    expect(step3.badge).toContain('GIỮ ĐỎ');

    const recoveryState: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'RED',
          crossLamp: 'GREEN_COUNTDOWN',
          phaseRemainingSec: 4,
          pendingSwitchReason: 'PWBP_DISCHARGE',
        },
      },
    };
    const step4 = describePhase(recoveryState);
    expect(step4.phaseIndex).toBe(4);
    expect(step4.badge).toContain('GIẢI TỎA');
  });

  it('narrates 3s-tail 8s cross-red trigger and 2s all-red clearance phases without place names', () => {
    const base = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');
    const forbidden = /Chùa Bộc|Tây Sơn|Ngã Tư Sở|Trường Chinh|Hàng Xanh|Hà Nội|TP\.HCM|Ngọc Hồi|Văn Điển/i;

    const tailTrigger: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'GREEN_COUNTDOWN',
          crossLamp: 'RED',
          phaseRemainingSec: 3.0,
          crossRedCountdownSec: 8.0,
        },
      },
    };
    const tailNarr = describePhase(tailTrigger);
    expect(tailNarr.phaseIndex).toBe(2);
    expect(tailNarr.badge).toContain('8S XANH');
    const tailCopy = `${tailNarr.badge} ${tailNarr.headline} ${tailNarr.subtitle}`;
    expect(tailCopy).toMatch(/8s/i);
    expect(tailCopy).toMatch(/đỏ/i);
    expect(tailCopy).not.toMatch(forbidden);

    const allRedCross: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'RED',
          crossLamp: 'RED',
          allRedNextAxis: 'CROSS',
          phaseRemainingSec: 2.0,
          crossRedCountdownSec: 2.0,
          mainRedCountdownSec: null,
        },
      },
    };
    const allRedCrossNarr = describePhase(allRedCross);
    expect(allRedCrossNarr.phaseIndex).toBe(2);
    expect(allRedCrossNarr.badge).toContain('TOÀN ĐỎ 2S');
    expect(allRedCrossNarr.tone).toBe('warning');
    expect(`${allRedCrossNarr.badge} ${allRedCrossNarr.headline} ${allRedCrossNarr.subtitle}`).not.toMatch(forbidden);

    const allRedMain: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'RED',
          crossLamp: 'RED',
          allRedNextAxis: 'MAIN',
          phaseRemainingSec: 2.0,
          mainRedCountdownSec: 2.0,
          crossRedCountdownSec: null,
        },
      },
    };
    const allRedMainNarr = describePhase(allRedMain);
    expect(allRedMainNarr.phaseIndex).toBe(4);
    expect(allRedMainNarr.badge).toContain('GIẢI TỎA');
    expect(allRedMainNarr.tone).toBe('active');
    expect(`${allRedMainNarr.badge} ${allRedMainNarr.headline} ${allRedMainNarr.subtitle}`).not.toMatch(forbidden);

    const yellowState: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'YELLOW',
          crossLamp: 'RED',
          phaseRemainingSec: 2.4,
          crossRedCountdownSec: 4.4,
        },
      },
    };
    const yellowNarr = describePhase(yellowState);
    expect(yellowNarr.phaseIndex).toBe(2);
    expect(yellowNarr.badge).toContain('ĐÈN VÀNG 3S');
    expect(yellowNarr.subtitle).toContain('05');
  });

  it('highlights BASELINE intersection A gridlock clearly when box A is locked', () => {
    const base = createInitialWorld(getScenario('peak-corridor'), 'BASELINE');
    const gridlocked: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: { ...base.signal.nodeA, mainLamp: 'RED', crossLamp: 'GREEN_FREE' },
      },
      vehicles: [
        {
          id: 'b-trap',
          kind: 'bus',
          stream: 'MAIN_EB',
          laneIndex: 1,
          lengthM: 10.5,
          widthM: 2.55,
          x: 49,
          y: 60.5,
          headingRad: 0,
          speedMps: 0,
          maxSpeedMps: 7.2,
          committedA: true,
          committedB: false,
          waitedSec: 3,
          hasStopped: true,
          blockedInBoxA: true,
        },
      ],
    };

    const narration = describePhase(gridlocked);
    expect(narration.phaseIndex).toBe(3);
    expect(narration.tone).toBe('danger');
  });
});

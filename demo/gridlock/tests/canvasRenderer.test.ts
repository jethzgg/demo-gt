import { describe, expect, it } from 'vitest';
import { createInitialMetrics } from '../src/core/metrics';
import { getScenario } from '../src/core/scenarios';
import { createInitialWorld } from '../src/core/simulationEngine';
import type { PhaseLampState, Vehicle, WorldState } from '../src/core/types';
import { formatCountdownDigits, renderWorldCanvas } from '../src/ui/canvasRenderer';
import { describePhase } from '../src/ui/phaseNarrator';

interface FillTextCall {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly maxWidth: number | undefined;
}

interface DrawStyleCall {
  readonly op: string;
  readonly fillStyle: string;
  readonly strokeStyle: string;
  readonly globalAlpha: number;
}

interface LineCall {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

function createFakeCanvasContext() {
  const calls: FillTextCall[] = [];
  const styleCalls: DrawStyleCall[] = [];
  const lines: LineCall[] = [];
  let lastPoint = { x: 0, y: 0 };
  const noop = () => {};

  const record = (op: string) => {
    styleCalls.push({
      op,
      fillStyle: ctx.fillStyle,
      strokeStyle: ctx.strokeStyle,
      globalAlpha: ctx.globalAlpha,
    });
  };

  const ctx = {
    save: noop,
    restore: noop,
    fillRect: () => record('fillRect'),
    strokeRect: () => record('strokeRect'),
    rect: noop,
    clip: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: (x: number, y: number) => {
      lastPoint = { x, y };
    },
    lineTo: (x: number, y: number) => {
      lines.push({ x1: lastPoint.x, y1: lastPoint.y, x2: x, y2: y });
      lastPoint = { x, y };
    },
    quadraticCurveTo: noop,
    arc: noop,
    roundRect: noop,
    fill: () => record('fill'),
    stroke: () => record('stroke'),
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillText: (text: string, x: number, y: number, maxWidth?: number) => {
      calls.push({ text, x, y, maxWidth });
    },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    globalAlpha: 1,
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    calls,
    styleCalls,
    lines,
  };
}

const FORBIDDEN_PLACE_NAMES =
  /Chùa Bộc|Tây Sơn|Ngã Tư Sở|Trường Chinh|Hàng Xanh|Hà Nội|TP\.HCM|Ngọc Hồi|Văn Điển/i;

function makeTrappedVehicle(): Vehicle {
  return {
    id: 'bus-trap',
    kind: 'bus',
    stream: 'MAIN_EB',
    laneIndex: 1,
    lengthM: 10.5,
    widthM: 2.55,
    x: 50,
    y: 60.5,
    headingRad: 0,
    speedMps: 0,
    maxSpeedMps: 7.2,
    committedA: true,
    committedB: false,
    waitedSec: 5,
    hasStopped: true,
    blockedInBoxA: true,
  };
}

describe('A/B Street gridlock canvasRenderer & neutral copy', () => {
  // Review Focus #4
  it('test_canvas_and_narrator_omit_place_names', () => {
    const scenario = getScenario('peak-corridor');
    const lamps: PhaseLampState[] = ['GREEN_FREE', 'GREEN_COUNTDOWN', 'YELLOW', 'RED'];

    for (const mode of ['BASELINE', 'SOLUTION'] as const) {
      const base = createInitialWorld(scenario, mode);
      for (const mainLamp of lamps) {
        const crossLamp: PhaseLampState = mainLamp === 'RED' ? 'GREEN_FREE' : 'RED';
        const world: WorldState = {
          ...base,
          signal: {
            ...base.signal,
            nodeA: {
              ...base.signal.nodeA,
              mainLamp,
              crossLamp,
              phaseRemainingSec: mainLamp === 'GREEN_COUNTDOWN' ? 5 : mainLamp === 'YELLOW' ? 2 : 0,
            },
          },
        };
        const narr = describePhase(world);
        expect(`${narr.badge} ${narr.headline} ${narr.subtitle}`).not.toMatch(
          FORBIDDEN_PLACE_NAMES,
        );

        const fake = createFakeCanvasContext();
        renderWorldCanvas(fake.ctx, world, createInitialMetrics(), 640, 440, {
          panelTitle: mode === 'BASELINE' ? 'HIỆN TRẠNG • ĐÈN CỐ ĐỊNH' : 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
          reducedMotion: false,
        });
        for (const call of fake.calls) {
          expect(call.text).not.toMatch(FORBIDDEN_PLACE_NAMES);
        }
      }
    }
  });

  // Review Focus #4
  it('test_abstreet_canvas_renders_dual_camera_strip_and_colorblind_safe_box', () => {
    const solWorld = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');
    const solCtx = createFakeCanvasContext();
    renderWorldCanvas(solCtx.ctx, solWorld, createInitialMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
      reducedMotion: false,
    });

    expect(solCtx.calls.find((c) => c.text.includes('Trục chính'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Đường cắt A'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Đường cắt B'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Nút A'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Nút B'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('0–50m'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('50–100m'))?.maxWidth).toBeDefined();

    const base = createInitialWorld(getScenario('peak-corridor'), 'BASELINE');
    const trappedWorld: WorldState = {
      ...base,
      timeSec: 48,
      vehicles: [makeTrappedVehicle()],
      signal: {
        ...base.signal,
        nodeA: { ...base.signal.nodeA, mainLamp: 'RED', crossLamp: 'GREEN_FREE' },
      },
    };
    const baseCtx = createFakeCanvasContext();
    renderWorldCanvas(baseCtx.ctx, trappedWorld, createInitialMetrics(), 640, 440, {
      panelTitle: 'HIỆN TRẠNG • ĐÈN CỐ ĐỊNH',
      reducedMotion: false,
    });

    const diagonalHatches = baseCtx.lines.filter(
      (l) => Math.abs(l.x2 - l.x1) > 4 && Math.abs(l.y2 - l.y1) > 4,
    );
    expect(diagonalHatches.length).toBeGreaterThanOrEqual(4);
  });

  // Review Focus #5
  it('test_reduced_motion_disables_box_pulse', () => {
    const base = createInitialWorld(getScenario('peak-corridor'), 'BASELINE');
    const sharedBox = {
      ...base,
      vehicles: [makeTrappedVehicle()],
      signal: {
        ...base.signal,
        nodeA: { ...base.signal.nodeA, mainLamp: 'RED' as const, crossLamp: 'GREEN_FREE' as const },
      },
    };
    const worldA: WorldState = { ...sharedBox, timeSec: 48.0 };
    const worldB: WorldState = { ...sharedBox, timeSec: 48.25 };

    const ctxA = createFakeCanvasContext();
    const ctxB = createFakeCanvasContext();
    renderWorldCanvas(ctxA.ctx, worldA, createInitialMetrics(), 640, 440, {
      panelTitle: 'HIỆN TRẠNG • ĐÈN CỐ ĐỊNH',
      reducedMotion: true,
    });
    renderWorldCanvas(ctxB.ctx, worldB, createInitialMetrics(), 640, 440, {
      panelTitle: 'HIỆN TRẠNG • ĐÈN CỐ ĐỊNH',
      reducedMotion: true,
    });

    expect(ctxA.styleCalls).toEqual(ctxB.styleCalls);
  });

  it('test_mobile_strip_and_map_labels_have_non_overlapping_bounds', () => {
    const base = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');
    const world: WorldState = {
      ...base,
      occupancy: { ...base.occupancy, advisoryNoEntry: true },
      signal: {
        ...base.signal,
        nodeA: { ...base.signal.nodeA, mainLamp: 'RED', crossLamp: 'GREEN_FREE' },
      },
    };

    const mobileCtx = createFakeCanvasContext();
    renderWorldCanvas(mobileCtx.ctx, world, createInitialMetrics(), 375, 280, {
      panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
      reducedMotion: false,
    });

    const camBCall = mobileCtx.calls.find((c) => c.text.includes('50–100m'));
    const pwbpCall = mobileCtx.calls.find((c) => c.y === 49 && c.text.includes('PWBP'));
    expect(camBCall).toBeDefined();
    expect(pwbpCall).toBeDefined();
    const camBEnd = camBCall!.x + (camBCall!.maxWidth ?? 80);
    const pwbpStart = pwbpCall!.x - (pwbpCall!.maxWidth ?? 70);
    expect(camBEnd).toBeLessThanOrEqual(pwbpStart - 4);

    // Also verify Nút A and Đường cắt A don't sit inside boxA pill or buildings
    const nutACall = mobileCtx.calls.find((c) => c.text === 'Nút A');
    const boxPillCall = mobileCtx.calls.find((c) => c.text.includes('Lòng nút A'));
    expect(nutACall).toBeDefined();
    expect(boxPillCall).toBeDefined();
    expect(Math.abs(nutACall!.x - boxPillCall!.x)).toBeGreaterThan(20);
  });

  it('renders dual LED counters showing 03 green + 08 cross red simultaneously and 02 during all-red', () => {
    const base = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');

    // 1) Main green 5s left -> cross red must show ĐỎ (no digits)
    const earlyGreen: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'GREEN_COUNTDOWN',
          crossLamp: 'RED',
          phaseRemainingSec: 5.0,
          crossRedCountdownSec: null,
        },
      },
    };
    const ctxEarly = createFakeCanvasContext();
    renderWorldCanvas(ctxEarly.ctx, earlyGreen, createInitialMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
    });
    const earlyNodeA = ctxEarly.calls.filter((c) => c.x < 320);
    expect(earlyNodeA.some((c) => c.text === '05')).toBe(true);
    expect(earlyNodeA.some((c) => c.text === '08')).toBe(false);
    expect(earlyNodeA.some((c) => c.text === 'ĐỎ')).toBe(true);

    // 2) Main green hits last 3s -> Main LED shows 03 AND Cross LED shows 08 simultaneously (no fp 09 glitch)
    const lastThree: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'GREEN_COUNTDOWN',
          crossLamp: 'RED',
          phaseRemainingSec: 3.0000001,
          crossRedCountdownSec: 8.0000001,
        },
      },
    };
    const ctxThree = createFakeCanvasContext();
    renderWorldCanvas(ctxThree.ctx, lastThree, createInitialMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
    });
    const threeNodeA = ctxThree.calls.filter((c) => c.x < 320);
    expect(threeNodeA.some((c) => c.text === '03')).toBe(true);
    expect(threeNodeA.some((c) => c.text === '08')).toBe(true);
    expect(threeNodeA.some((c) => c.text === '09')).toBe(false);
    expect(threeNodeA.some((c) => c.text === 'ĐỎ')).toBe(false);

    // 3) All-red clearance (2s) -> Main shows ĐỎ and Cross shows 02
    const allRed: WorldState = {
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
    const ctxAllRed = createFakeCanvasContext();
    renderWorldCanvas(ctxAllRed.ctx, allRed, createInitialMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
    });
    const allRedNodeA = ctxAllRed.calls.filter((c) => c.x < 320);
    expect(allRedNodeA.some((c) => c.text === '02')).toBe(true);
    expect(allRedNodeA.some((c) => c.text === 'ĐỎ')).toBe(true);
  });

  it('formats countdown digits safely without fp overshoot and renders mirrored YELLOW/CROSS LEDs', () => {
    expect(formatCountdownDigits(8.0)).toBe('08');
    expect(formatCountdownDigits(8.0000001)).toBe('08');
    expect(formatCountdownDigits(3.0000001)).toBe('03');
    expect(formatCountdownDigits(0.2)).toBe('01');
    expect(formatCountdownDigits(0)).toBe('01');

    const base = createInitialWorld(getScenario('peak-corridor'), 'SOLUTION');
    const yellowWorld: WorldState = {
      ...base,
      signal: {
        ...base.signal,
        nodeA: {
          ...base.signal.nodeA,
          mainLamp: 'YELLOW',
          crossLamp: 'RED',
          phaseRemainingSec: 3.0,
          crossRedCountdownSec: 5.0,
        },
        nodeB: {
          ...base.signal.nodeB,
          mainLamp: 'RED',
          crossLamp: 'GREEN_COUNTDOWN',
          phaseRemainingSec: 3.0,
          mainRedCountdownSec: 8.0,
          crossRedCountdownSec: null,
        },
      },
    };
    const ctx = createFakeCanvasContext();
    renderWorldCanvas(ctx.ctx, yellowWorld, createInitialMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP • ĐÈN BIẾT NHÌN XA',
    });
    const nodeACalls = ctx.calls.filter((c) => c.x < 320);
    const nodeBCalls = ctx.calls.filter((c) => c.x >= 320);
    expect(nodeACalls.some((c) => c.text === '03')).toBe(true);
    expect(nodeACalls.some((c) => c.text === '05')).toBe(true);
    expect(nodeBCalls.some((c) => c.text === '08')).toBe(true);
    expect(nodeBCalls.some((c) => c.text === '03')).toBe(true);
  });
});

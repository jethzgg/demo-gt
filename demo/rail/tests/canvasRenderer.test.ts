import { describe, expect, it } from 'vitest';
import { WORLD_GEOMETRY } from '../src/core/geometry';
import { createEmptyMetrics } from '../src/core/metrics';
import { getScenario } from '../src/core/scenarios';
import { createInitialWorld } from '../src/core/simulationEngine';
import type { LampState } from '../src/core/types';
import { renderWorldCanvas } from '../src/ui/canvasRenderer';
import { describePhase } from '../src/ui/phaseNarrator';

interface FillTextCall {
  readonly text: string;
  readonly maxWidth: number | undefined;
}

interface ArcFillCall {
  readonly fillStyle: string;
  readonly r: number;
}

interface LineCall {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

function createFakeCanvasContext() {
  const calls: FillTextCall[] = [];
  const arcFills: ArcFillCall[] = [];
  const lines: LineCall[] = [];
  let lastPoint = { x: 0, y: 0 };
  let lastArc: { r: number } | null = null;
  const noop = () => {};

  const ctx = {
    save: noop,
    restore: noop,
    fillRect: noop,
    strokeRect: noop,
    rect: noop,
    clip: noop,
    beginPath: () => {
      lastArc = null;
    },
    closePath: noop,
    moveTo: (x: number, y: number) => {
      lastPoint = { x, y };
    },
    lineTo: (x: number, y: number) => {
      lines.push({ x1: lastPoint.x, y1: lastPoint.y, x2: x, y2: y });
      lastPoint = { x, y };
    },
    quadraticCurveTo: noop,
    arc: (_x: number, _y: number, r: number) => {
      lastArc = { r };
    },
    roundRect: noop,
    fill: () => {
      if (lastArc) {
        arcFills.push({ fillStyle: ctx.fillStyle, r: lastArc.r });
      }
    },
    stroke: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillText: (text: string, _x: number, _y: number, maxWidth?: number) => {
      calls.push({ text, maxWidth });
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
    arcFills,
    lines,
  };
}

const FORBIDDEN_PLACE_NAMES = /Ngọc Hồi|Phan Trọng Tuệ|Văn Điển|QL1A|TL70/i;

describe('A/B Street canvasRenderer & neutral copy', () => {
  // Review Focus #1
  it('test_canvas_and_narrator_omit_place_names', () => {
    const scenario = getScenario('peak-standard');
    const lamps: LampState[] = [
      'GREEN_FREE',
      'GREEN_COUNTDOWN',
      'YELLOW',
      'RED_CLEARANCE',
      'RED_GATE_CLOSED',
      'RED_RECOVERY',
    ];

    for (const mode of ['BASELINE', 'SOLUTION'] as const) {
      const base = createInitialWorld(scenario, mode);
      for (const leftTurnLamp of lamps) {
        const world = {
          ...base,
          signal: { ...base.signal, leftTurnLamp, phaseRemainingSec: 4 },
        };
        const narr = describePhase(world);
        expect(`${narr.badge} ${narr.headline} ${narr.subtitle}`).not.toMatch(FORBIDDEN_PLACE_NAMES);

        const fake = createFakeCanvasContext();
        renderWorldCanvas(fake.ctx, world, createEmptyMetrics(), 640, 440, {
          panelTitle: mode === 'BASELINE' ? 'HIỆN TRẠNG' : 'GIẢI PHÁP',
          reducedMotion: false,
        });
        for (const call of fake.calls) {
          expect(call.text).not.toMatch(FORBIDDEN_PLACE_NAMES);
        }
      }
    }
  });

  // Review Focus #2
  it('test_abstreet_canvas_renders_radar_and_colorblind_safe_zone', () => {
    const solBase = createInitialWorld(getScenario('peak-standard'), 'SOLUTION');
    const solWorld = {
      ...solBase,
      train: { ...solBase.train, distanceToCrossingM: 900 },
      prediction: {
        source: 'UPSTREAM_SENSOR' as const,
        status: 'APPROACHING' as const,
        etaToTrainSec: 60,
        etaToGateStartSec: 40,
      },
    };
    const solCtx = createFakeCanvasContext();
    renderWorldCanvas(solCtx.ctx, solWorld, createEmptyMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP',
      reducedMotion: false,
    });

    expect(solCtx.calls.find((c) => c.text.includes('Đường chính'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Đường nhánh'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Đường sắt'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('1200m'))?.maxWidth).toBeDefined();
    expect(solCtx.calls.find((c) => c.text.includes('Đường ngang'))?.maxWidth).toBeDefined();

    const base = createInitialWorld(getScenario('peak-standard'), 'BASELINE');
    const trappedWorld = {
      ...base,
      barrier: { phase: 'CLOSED' as const, closeRatio: 1, bellFlashing: true },
      vehicles: [
        {
          id: 'c-trap',
          kind: 'car' as const,
          stream: 'NB_LEFT' as const,
          lengthM: 4.5,
          widthM: 1.9,
          progressM: WORLD_GEOMETRY.eastBarrierProgressM - 1.5,
          speedMps: 0,
          maxSpeedMps: 9,
          committed: true,
          waitedSec: 4,
          hasStopped: true,
          pose: { x: 75.5, y: 58.5, headingRad: Math.PI },
        },
      ],
    };
    const baseCtx = createFakeCanvasContext();
    renderWorldCanvas(baseCtx.ctx, trappedWorld, createEmptyMetrics(), 640, 440, {
      panelTitle: 'HIỆN TRẠNG',
      reducedMotion: false,
    });

    const diagonalHatches = baseCtx.lines.filter(
      (l) => Math.abs(l.x2 - l.x1) > 4 && Math.abs(l.y2 - l.y1) > 4,
    );
    expect(diagonalHatches.length).toBeGreaterThanOrEqual(4);
  });

  // Review Focus #5
  it('test_reduced_motion_disables_strobe_flashing', () => {
    const base = createInitialWorld(getScenario('peak-standard'), 'SOLUTION');
    const worldA = {
      ...base,
      timeSec: 10.0,
      barrier: { phase: 'LOWERING' as const, closeRatio: 0.5, bellFlashing: true },
    };
    const worldB = { ...worldA, timeSec: 10.25 };

    const ctxA = createFakeCanvasContext();
    const ctxB = createFakeCanvasContext();
    renderWorldCanvas(ctxA.ctx, worldA, createEmptyMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP',
      reducedMotion: true,
    });
    renderWorldCanvas(ctxB.ctx, worldB, createEmptyMetrics(), 640, 440, {
      panelTitle: 'GIẢI PHÁP',
      reducedMotion: true,
    });

    expect(ctxA.arcFills).toEqual(ctxB.arcFills);
  });
});

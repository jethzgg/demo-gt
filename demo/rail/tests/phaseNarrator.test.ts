import { describe, expect, it } from 'vitest';
import { getScenario } from '../src/core/scenarios';
import { createInitialWorld } from '../src/core/simulationEngine';
import { describePhase } from '../src/ui/phaseNarrator';

const FORBIDDEN_PLACE_NAMES = /Ngọc Hồi|Phan Trọng Tuệ|Văn Điển|QL1A|TL70/i;

describe('phaseNarrator', () => {
  it('announces 8s green countdown and 3s yellow clearly without specific place names', () => {
    const base = createInitialWorld(getScenario('peak-standard'), 'SOLUTION');
    const greenCd = describePhase({
      ...base,
      signal: { ...base.signal, leftTurnLamp: 'GREEN_COUNTDOWN', phaseRemainingSec: 5.4 },
    });
    expect(greenCd.headline).toContain('8 giây cuối xanh');
    expect(greenCd.subtitle).toContain('6');
    expect(`${greenCd.badge} ${greenCd.headline} ${greenCd.subtitle}`).not.toMatch(FORBIDDEN_PLACE_NAMES);

    const yellow = describePhase({
      ...base,
      signal: { ...base.signal, leftTurnLamp: 'YELLOW', phaseRemainingSec: 2.2 },
    });
    expect(yellow.headline).toContain('Đèn vàng');
    expect(`${yellow.badge} ${yellow.headline} ${yellow.subtitle}`).not.toMatch(FORBIDDEN_PLACE_NAMES);
  });

  it('highlights cleared track buffer during RED_CLEARANCE without place names', () => {
    const sol = createInitialWorld(getScenario('peak-standard'), 'SOLUTION');
    const clearNarr = describePhase({
      ...sol,
      signal: { ...sol.signal, leftTurnLamp: 'RED_CLEARANCE', phaseElapsedSec: 10 },
    });
    expect(clearNarr.headline).toContain('Đỏ sớm');
    expect(clearNarr.subtitle).toContain('xả');
    expect(`${clearNarr.badge} ${clearNarr.headline} ${clearNarr.subtitle}`).not.toMatch(FORBIDDEN_PLACE_NAMES);
  });
});

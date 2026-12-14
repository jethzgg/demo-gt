import type { ComparisonState } from '../core/types';
import { getPhaseTrackSegments } from './simulationBridge';

export interface TimelineBarHandle {
  readonly element: HTMLElement;
  readonly update: (state: ComparisonState) => void;
}

function formatClock(sec: number): string {
  const whole = Math.max(0, Math.round(sec));
  const mins = Math.floor(whole / 60);
  const remSec = whole % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
}

export function mountTimelineBar(onSeek: (timeSec: number) => void): TimelineBarHandle {
  const root = document.createElement('section');
  root.className = 'timeline-bar';
  root.setAttribute('aria-label', 'Thanh tua thời gian mô phỏng');

  const scrubberWrap = document.createElement('div');
  scrubberWrap.className = 'timeline-scrubber-wrap';

  const phaseTrack = document.createElement('div');
  phaseTrack.className = 'timeline-phase-track';
  phaseTrack.setAttribute('aria-hidden', 'true');

  const fillBar = document.createElement('div');
  fillBar.className = 'timeline-fill';

  const scrubber = document.createElement('input');
  scrubber.type = 'range';
  scrubber.className = 'timeline-scrubber';
  scrubber.min = '0';
  scrubber.max = '105';
  scrubber.step = '0.5';
  scrubber.value = '0';
  scrubber.setAttribute('aria-label', 'Tua thời gian mô phỏng');
  scrubber.addEventListener('input', () => {
    onSeek(Number(scrubber.value));
  });

  scrubberWrap.append(phaseTrack, fillBar, scrubber);

  const timeReadout = document.createElement('span');
  timeReadout.className = 'timeline-readout';
  timeReadout.textContent = '00:00 / 01:45';

  root.append(scrubberWrap, timeReadout);

  let renderedTrackKey = '';

  return {
    element: root,
    update: (state) => {
      const duration = state.scenario.durationSec;
      const current = state.solution.timeSec;
      scrubber.max = String(duration);
      scrubber.value = current.toFixed(1);
      const pct = duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
      fillBar.style.width = `${pct.toFixed(1)}%`;
      timeReadout.textContent = `${formatClock(current)} / ${formatClock(duration)}`;

      const trackKey = `${state.scenario.id}:${state.params.trainSpeedKmh}:${state.params.clearanceWindowSec}:${state.params.recoveryHoldSec}`;
      if (trackKey !== renderedTrackKey) {
        renderedTrackKey = trackKey;
        const segments = getPhaseTrackSegments(state.scenario.id, state.params);
        phaseTrack.replaceChildren();
        for (const seg of segments) {
          const slice = document.createElement('span');
          slice.className = `timeline-phase-seg tone-${seg.tone}`;
          slice.style.width = `${seg.widthPct.toFixed(2)}%`;
          slice.title = seg.label;
          phaseTrack.appendChild(slice);
        }
      }
    },
  };
}

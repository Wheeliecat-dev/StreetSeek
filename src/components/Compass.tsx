import { t } from '../lib/language';
import type { Ref } from 'react';

const PX_PER_DEGREE = 2;
/** The tape runs past north on both sides, so the window never shows its end. */
const FROM = -90;
const TO = 450;
const NAMES = [t('N'), t('NE'), t('E'), t('SE'), t('S'), t('SW'), t('W'), t('NW')];
const MARKS = Array.from({ length: (TO - FROM) / 15 + 1 }, (_, i) => FROM + i * 15);

/** Turns the compass to a bearing. Called for every drawn frame, so it skips React. */
export function turnCompass(compass: HTMLElement, yaw: number): void {
  const [tape, degrees] = compass.querySelectorAll<HTMLElement>('.compass-tape, output');
  tape.style.transform = `translateX(${(FROM - yaw) * PX_PER_DEGREE}px)`;
  degrees.textContent = `${Math.round(yaw) % 360}°`;
}

/** A strip of bearings; the pointer marks the centre of the view. */
export function Compass({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="compass" aria-hidden="true">
      <div className="compass-window">
        <div className="compass-tape">
          {MARKS.map((mark) => {
            const name = mark % 45 === 0 ? NAMES[((mark + 360) % 360) / 45] : null;
            return (
              <span key={mark} className={mark % 90 === 0 ? 'cardinal' : undefined} style={{ left: (mark - FROM) * PX_PER_DEGREE }}>
                {name ?? <i />}
              </span>
            );
          })}
        </div>
      </div>
      <output />
    </div>
  );
}

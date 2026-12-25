import type { ReactNode, Ref } from 'react';
import { t } from '../lib/language';

interface Props {
  needle?: Ref<SVGSVGElement>;
  canPan: boolean;
  /** Absent in Pixel Cities, which has no compass. */
  onNorth?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  /** Absent while the player is still at the start. */
  onReturn?: () => void;
  /** More buttons, below the others. */
  children?: ReactNode;
}

export function ViewControls({ needle, canPan, onNorth, onZoomIn, onZoomOut, onReturn, children }: Props) {
  return (
    <div className="view-controls">
      {onNorth && (
        <button
          className="round-btn"
          disabled={!canPan}
          onClick={onNorth}
          aria-label={canPan ? t('Compass: face north') : t('Compass')}
          title={canPan ? t('Face north') : t('Compass')}
        >
          <svg ref={needle} viewBox="0 0 24 24" aria-hidden="true">
            <path className="north" d="M12 2 16 12H8Z" /><path className="south" d="M12 22 8 12h8Z" />
          </svg>
        </button>
      )}
      {canPan && (
        <>
          <button className="round-btn" onClick={onZoomIn} aria-label={t('Zoom in')} title={t('Zoom in')}>+</button>
          <button className="round-btn" onClick={onZoomOut} aria-label={t('Zoom out')} title={t('Zoom out')}>&minus;</button>
        </>
      )}
      {onReturn && (
        <button className="round-btn" onClick={onReturn} aria-label={t('Return to start')} title={t('Return to start')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" /></svg>
        </button>
      )}
      {children}
    </div>
  );
}

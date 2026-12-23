import { useState, type ComponentProps } from 'react';
import { streetViewAvailable } from '../lib/streetView';
import { PanoramaViewer } from './PanoramaViewer';
import { StreetViewViewer } from './StreetViewViewer';

interface Props extends ComponentProps<typeof PanoramaViewer> {
  signedIn: boolean;
  duelId?: string;
}

/**
 * Signed-in players see Google Street View, guests see Panoramax. Where Google has
 * no picture or refuses, or today's share is used up, Panoramax shows the same street.
 * Mount it fresh for every street.
 */
export function StreetViewer({ signedIn, duelId, ...viewer }: Props) {
  const [google, setGoogle] = useState(signedIn && streetViewAvailable(duelId));
  return google
    ? <StreetViewViewer {...viewer} duelId={duelId} onUnavailable={() => setGoogle(false)} />
    : <PanoramaViewer {...viewer} />;
}

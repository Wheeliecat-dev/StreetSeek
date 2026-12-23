import { useState, type ComponentProps } from 'react';
import { streetViewAvailable } from '../lib/streetView';
import { PanoramaViewer } from './PanoramaViewer';
import { StreetViewViewer } from './StreetViewViewer';

interface Props extends ComponentProps<typeof PanoramaViewer> {
  signedIn: boolean;
}

/**
 * Signed-in players see Google Street View, guests see Panoramax. Where Google has
 * no picture or refuses, Panoramax shows the same street. Duels use Google's viewer directly.
 * Mount it fresh for every street.
 */
export function StreetViewer({ signedIn, ...viewer }: Props) {
  const [google, setGoogle] = useState(signedIn && streetViewAvailable());
  return google
    ? <StreetViewViewer {...viewer} onUnavailable={() => setGoogle(false)} />
    : <PanoramaViewer {...viewer} />;
}

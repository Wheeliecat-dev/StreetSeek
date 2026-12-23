/**
 * Recolours standard map tiles to the dusk palette. Each output channel is
 *   base + ink * (1 - green) + sea * (blue - red)
 * where ink picks out dark lettering and sea picks out blue water. The three
 * weights are solved so that land, water and lettering land on these colours;
 * roads and forest end up a little lighter than land.
 */
const LAND = [0x5d, 0x43, 0xa5];
const WATER = [0x22, 0x10, 0x46];
const LETTERING = [0xf5, 0xf1, 0xff];

/** How OpenStreetMap's own land and water colours read as ink and sea. */
const LAND_INK = 0.063, LAND_SEA = -0.035;
const WATER_INK = 0.173, WATER_SEA = 0.208;

const row = (channel: number): string => {
  const land = LAND[channel] / 255;
  const letteringRise = LETTERING[channel] / 255 - land;
  const waterRise = WATER[channel] / 255 - land;
  // Solve: ink * a + sea * b = rise, for lettering (ink 1, sea 0) and water, relative to land.
  const [a1, b1, a2, b2] = [1 - LAND_INK, -LAND_SEA, WATER_INK - LAND_INK, WATER_SEA - LAND_SEA];
  const det = a1 * b2 - a2 * b1;
  const ink = (letteringRise * b2 - waterRise * b1) / det;
  const sea = (a1 * waterRise - a2 * letteringRise) / det;
  const base = land - LAND_INK * ink - LAND_SEA * sea;
  return [-sea, -ink, sea, 0, base + ink].map((n) => n.toFixed(4)).join(' ');
};
const MATRIX = `${row(0)} ${row(1)} ${row(2)} 0 0 0 1 0`;

export function MapTint() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="map-tint" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
        <feColorMatrix values={MATRIX} />
      </filter>
    </svg>
  );
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_IMAGERY_PROVIDER?: string;
  readonly VITE_PANORAMAX_API?: string;
  readonly VITE_MAPILLARY_TOKEN?: string;
  readonly VITE_MAP_TILES?: string;
  readonly VITE_MAP_ATTRIBUTION?: string;
}

/// <reference types="vite/client" />
/// <reference types="google.maps" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_IMAGERY_PROVIDER?: string;
  readonly VITE_PANORAMAX_API?: string;
  readonly VITE_MAPILLARY_TOKEN?: string;
  readonly VITE_STREET_VIEW_KEY?: string;
  readonly VITE_KOFI_URL?: string;
  readonly VITE_PAYPAL_URL?: string;
  readonly VITE_MAP_TILES?: string;
  readonly VITE_MAP_ATTRIBUTION?: string;
}

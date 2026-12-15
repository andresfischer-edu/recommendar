/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly [key: string]: any;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __DEMO_MODE__: boolean;

interface PublicRuntimeConfig {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_PASSWORD_PEPPER?: string;
  readonly VITE_DEMO_MODE?: string;
}

interface Window {
  __RECOMMEND_CONFIG__?: PublicRuntimeConfig;
}

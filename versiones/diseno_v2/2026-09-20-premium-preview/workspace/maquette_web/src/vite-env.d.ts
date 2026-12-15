/// <reference types="vite/client" />

interface ImportMetaEnv {readonly VITE_APP_ENV?:'production'|'staging';readonly VITE_INVENTORY_DEV_DELAY_MS?:string;readonly VITE_INVENTORY_DEV_FAIL?:string;readonly VITE_PROMOVEN_CALENDAR_URL?:string;readonly VITE_PROMOVEN_WHATSAPP_NUMBER?:string;}
interface ImportMeta {readonly env:ImportMetaEnv;}

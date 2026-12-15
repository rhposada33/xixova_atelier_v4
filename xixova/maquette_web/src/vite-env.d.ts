/// <reference types="vite/client" />

interface ImportMetaEnv {readonly VITE_APP_ENV?:'production'|'staging'|'homologation';readonly VITE_VISUAL_EXPERIENCE_VERSION?:'v1'|'v2';readonly VITE_INVENTORY_DEV_DELAY_MS?:string;readonly VITE_INVENTORY_DEV_FAIL?:string;readonly VITE_PROMOVEN_CALENDAR_URL?:string;readonly VITE_PROMOVEN_LEGAL_ENTITY?:string;readonly VITE_PROMOVEN_CNPJ?:string;readonly VITE_PROMOVEN_ADDRESS?:string;readonly VITE_PROMOVEN_PRIVACY_CONTACT?:string;readonly VITE_PROMOVEN_PRIVACY_APPROVED?:string;readonly VITE_PROMOVEN_WHATSAPP_NUMBER?:string;}
interface ImportMeta {readonly env:ImportMetaEnv;}

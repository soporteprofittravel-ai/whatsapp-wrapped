# ChatWrapped — Tu Wrapped de WhatsApp

Web App móvil-first estilo Spotify Wrapped para analizar chats de WhatsApp 100% client-side (privacidad total), con 7 Stories interactivas, tarjeta descargable 9:16 para Instagram Stories, pasarela de pago en Bolívares por Pago Móvil con tasa BCV en vivo conectada a Supabase y panel `/admin`.

## Características
- **100% Privado (Client-Side):** El archivo `.txt` o `.zip` se procesa únicamente en el navegador usando `JSZip`.
- **Parser multiplataforma:** Soporta formatos Android e iOS en español e inglés (12h `a. m.` / `p. m.` / `AM` / `PM` y 24h), ignorando mensajes de sistema y multimedia omitido.
- **7 Stories Interactivas:**
  1. Total de mensajes, días activos y primer mensaje (Gratis)
  2. ¿Quién habla más? con barras comparativas (Gratis)
  3. El que más tarda / Ghosting + iniciador de conversaciones (PRO)
  4. Top 5 palabras (sin conectores) y Top 5 emojis (PRO)
  5. Horario tóxico / nocturno (12AM–5AM), hora pico y día favorito (PRO)
  6. Diagnóstico de la relación + % de compatibilidad (PRO)
  7. Tarjeta resumen 9:16 exportable en PNG HD (1080×1920) compatible con navegadores internos de TikTok e Instagram (PRO)
- **Pago Móvil en Bolívares + Tasa BCV Automática:** Consulta `https://ve.dolarapi.com/v1/dolares/oficial` para calcular en vivo `price_usd * promedio` (con respaldo manual en `app_config` si falla la API), copiado de datos en 1 clic, códigos únicos `WRP-XXXX` en `unlock_orders` y acceso ilimitado en `localStorage`.
- **Panel `/admin`:** Protegido con `VITE_ADMIN_PIN`, aprobación/rechazo en 1 clic, botón de WhatsApp con mensaje prellenado, generador de códigos manuales VIP y editor de Pago Móvil, WhatsApp de soporte y tasa BCV de respaldo.

## Configuración de Supabase
1. Crea un proyecto en [Supabase](https://supabase.com).
2. Ve al **SQL Editor** y ejecuta el archivo [`supabase/schema.sql`](./supabase/schema.sql).
3. Copia tu `Project URL` y `anon public key` desde **Project Settings → API**.

## Variables de Entorno
Crea un archivo `.env` basado en `.env.example`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
VITE_ADMIN_PIN=2026
```

## Desarrollo Local
```bash
npm install
npm run dev
```

## Despliegue en Vercel
1. Conecta el repositorio en Vercel (framework preset: **Vite**).
2. Agrega `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_ADMIN_PIN` en **Environment Variables**.
3. `vercel.json` ya incluye el rewrite SPA para que `/admin` funcione correctamente.

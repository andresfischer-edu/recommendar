# Agents Configuration — Recommend.ar

## Lint
```bash
npm run lint          # runs tsc --noEmit
# or directly:
./node_modules/.bin/tsc --noEmit
# NOTE: `npx tsc` resolves to the wrong package (tsc@2.0.4) — never use it
```

## Tests
```bash
npm test              # runs both suites via tsx
# or individually:
npx tsx src/lib/document-extraction/__tests__/extractors.test.ts
npx tsx src/__tests__/security.test.ts
```

## Build
```bash
npm run build         # vite build + esbuild server bundle
```

## Dev Server
```bash
npm run dev           # runs tsx server.ts (requires .env)
```

## Documentation
- Índice general de documentación: `docs/README.md` (incluye specs de diseño y operativa).
- API del servidor: `docs/API_REFERENCIA.md`. Integraciones implementadas:
  `docs/GOOGLE_PLACES_IMPLEMENTACION.md`, `docs/EXTRACCION_DOCUMENTAL_Y_VCARD.md`,
  `docs/EMAIL_Y_NOTIFICACIONES.md` (correo propio con failover + validación de cuentas).
- Toda la doc se escribe en español; `docs/` describe el estado real del código.

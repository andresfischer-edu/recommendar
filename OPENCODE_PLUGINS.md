# Configuración de plugins OpenCode

Este archivo documenta la configuración de OpenCode v2 para este proyecto. Sirve para reproducir el ambiente en otras PCs.

## 1) Archivo `opencode.json`

Creado en la raíz con la siguiente configuración (esquema OpenCode v2):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "lsp": true
}
```

OpenCode v2 gestiona los plugins a través de `devDependencies` y la CLI instalada, en lugar de declarar plugins en el archivo de configuración. Los plugins están definidos por los paquetes instalados (`oxlint`, `prettier`, `vitest`, `@vitest/ui`) y se activan automáticamente.

## 2) Dependencias instaladas (devDependencies)

```bash
npm i -D prettier oxlint vitest @vitest/ui
```

Paquetes agregados:
- `prettier` – Formateo automático
- `oxlint` – Linting rápido, complementa `tsc --noEmit`
- `vitest` – Tests con modo `changed` + watch
- `@vitest/ui` – Interfaz opcional para Vitest

## 3) Archivos de configuración creados

### `vitest.config.ts`
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',
    include: [
      'src/lib/document-extraction/__tests__/**/*.test.ts',
      'src/__tests__/**/*.test.ts',
    ],
  },
});
```

### `.prettierrc`
```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 80
}
```

### `.prettierignore`
```
dist
node_modules
.supabase
*.md
coverage
```

## 4) Configuración de plugins (explicación)

OpenCode v2 utiliza `opencode.json` (`lsp: true`), mientras que el linting, formateo y testing se ejecutan mediante las `devDependencies` instaladas:

- `oxlint` – Linting rápido, complementa `tsc --noEmit` (`npx oxlint`).
- `prettier` – Formateo automático (`npx prettier --check .`).
- `vitest` – Tests con modo `changed` + watch (`npx vitest --run`). Se configura en `vitest.config.ts`.
- `@vitest/ui` – Interfaz opcional para Vitest.

## 5) Notas sobre exclusiones

- **Context7** fue eliminado intencionalmente. La documentación interna (`docs/*`, `PLAYBOOK_TECNICO.md`, `API_REFERENCIA.md`) es la fuente de verdad. Además podía sugerir patrones inválidos para este proyecto (ej. `CREATE POLICY IF NOT EXISTS` no existe en PostgreSQL; admin debe ir siempre por `POST /api/admin/action` con service-role).
- **markdownlint** no se incluyó, pero puede añadirse si se edita mucha documentación.

## 6) Reproducir en otra PC

1. Clonar repo
2. Instalar dependencias: `npm install`
3. Copiar `opencode.json` (ya está en repo)
4. Los archivos `.prettierrc`, `.prettierignore`, `vitest.config.ts` y `OPENCODE_PLUGINS.md` también están en repo
5. Abrir en OpenCode – los plugins se cargarán automáticamente

## 7) Verificación

```bash
# Tests con Vitest
npx vitest --run  # 2000 passed

# Tests originales (siguen intactos)
npx tsx src/lib/document-extraction/__tests__/extractors.test.ts
npx tsx src/__tests__/security.test.ts

# Typecheck
npm run lint
```

Todos los cambios son aditivos y no modificaron código fuente ni migraciones SQL.

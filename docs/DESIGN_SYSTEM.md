# Design System de Color — Recommend.ar (Identidad Purple & Cyan)

> Rediseño aplicado 2026-09-17. Solo color: no cambia layout, estructura de componentes,
> tipografía, espaciado ni jerarquía de contenido.

## 1. Identidad visual
Visual identity premium, moderna, tecnológica y profesional (estilo SaaS high-end, no gaming).
- **Púrpura** = identidad y reputación (marca, CTAs, estados interactivos, texto destacado).
- **Cian** = tecnología, verificación y confianza (acentos, badges de verificación, glows).
- Superficies: oscuras y neutras; el color se usa con mesura (sin neón excesivo).

## 2. Tokens de color (nueva paleta canónica)

### Fondos
| Token | Hex | Uso |
|---|---|---|
| `bg-base` | `#080A12` | Fondo principal (body, contenedor raíz de la app) |
| `bg-secondary` | `#0D1020` | Fondos secundarios / secciones / headers |
| `surface-card` | `#131726` | Cards y superficies principales |
| `surface-elevated` | `#191D2D` | Hover, superficies elevadas, pills activas |

### Bordes y texto
| Token | Hex | Uso |
|---|---|---|
| `border-default` | `#292E43` | Bordes neutros |
| `text-primary` | `#F8FAFC` | Texto principal |
| `text-secondary` | `#A7ADBF` | Texto secundario |
| `text-muted` | `#6F768A` | Texto desatendido / metadatos |

### Marca
| Token | Hex | Uso |
|---|---|---|
| `brand-royal` | `#7C3AED` | Púrpura real — marca principal, CTAs |
| `brand-violet` | `#A78BFA` | Violeta claro — texto/accent sobre púrpura |
| `brand-deep-violet` | `#5B21B6` | Deep violet — profundidad/glows |
| `brand-cyan` | `#06B6D4` | Cian — tecnología/verificación |
| `brand-cyan-bright` | `#22D3EE` | Cian brillante — highlights |
| `brand-cyan-deep` | `#0891B2` | Deep cyan — glows/deep acentos |

### Gradient principal
`#6366F1 → #7C3AED → #06B6D4`
Usado en: CTAs, headings con gradiente (`.gemini-gradient-text`), fondo de isotipo, bordes de avatar, charts.

### Semánticos (intencionalmente preservados)
| Estado | Hex |
|---|---|
| Verificado / positivo | `#10B981` (verde) |
| Pendiente / sin evaluaciones | `#F59E0B` (ámbar) |
| Errores (solo errores) | `#F43F5E` (rojo) |

### Colores de terceros (no se tocan)
- Google OAuth: `#EA4335`, `#FBBc05`, `#34A853`.
- LinkedIn OAuth: `#0A66C2`.

## 3. Mapeo viejo → nuevo (aplicado en 52 archivos + `index.css` + `index.html`)

### Marca
| Viejo | Nuevo | Nota |
|---|---|---|
| `#9b72cb` | `#7C3AED` | Púrpura principal (612 usos) |
| `#4285f4` | `#6366F1` | Inicio de gradientes (164 usos) |
| `#d96570` | `#06B6D4` | Fin de gradientes (127 usos) |
| `#d8b4fe` | `#A78BFA` | Texto púrpura claro |
| `#8a5ebf` / `#8a5cb8` | `#6D28D9` | Hover de botones púrpura |
| `#d93380` / `#0f14f9` / `#6633d9` | `#06B6D4` / `#6366F1` / `#7C3AED` | Isotipo (SVG) |
| `#33c999` | `#22D3EE` | Check del isotipo |
| `#93bbf8` / `#93c5fd` | `#22D3EE` | Azules claros (stats, badges) |

### Fondos y superficies
| Viejo | Nuevo |
|---|---|
| `#0e0e11` / `#121313` | `#080A12` |
| `#101114` / `#121316` / `#141518` / `#161719` | `#0D1020` |
| `#131314` / `#16171a` / `#171819` / `#18191b` / `#1a1a1e` / `#1a1b1e` / `#1e1f20` | `#131726` |
| `#242629` / `#252628` / `#25272a` / `#262729` / `#28292c` / `#2e2f30` | `#191D2D` |
| `#e3e3e3` | `#F8FAFC` |

### Glows ambientales (`src/App.tsx`)
| Viejo | Nuevo |
|---|---|
| `#1a237e` | `#5B21B6` (violeta profundo — glow superior izquierdo) |
| `#4a148c` | `#7C3AED` (púrpura — glow inferior derecho) |
| `#0d47a1` | `#06B6D4` (cian — glow superior derecho) |
| `#bfdbfe` / `#e9d5ff` / `#fed7aa` (modo claro) | `#C7D2FE` / `#DDD6FE` / `#A5F3FC` |

### rgba() (índices y glows)
| Viejo | Nuevo |
|---|---|
| `rgba(155,114,203,…)` | `rgba(124,58,237,…)` |
| `rgba(217,101,112,…)` | `rgba(6,182,212,…)` |
| `rgba(66,133,244,…)` | `rgba(99,102,241,…)` |
| `rgba(30,31,32,…)` | `rgba(19,23,38,…)` |
| `rgba(46,47,48,…)` | `rgba(25,29,45,…)` |

## 4. Qué se hizo y qué se dejó intacto a propósito
- Se recoloraron: `index.css` (base `body`, `.frosted-glass*`, `.gemini-gradient-*`, selectores de modo claro), `index.html` (clases del `body`), `src/App.tsx` (fondo raíz + orbes de glow), `src/components/ui/RecommendIsotipo.tsx` (gradientes del logo).
- **Se preservó** el sistema neutro `border-white/*`, `text-white/*` y la CSS de modo claro (`.light …`): trabajan sobre opacidades que siguen derivando de las nuevas superficies, y el modo claro queda operativo (por eso los selectores de la CSS también se reflejaron en los `bg-[#…]` nuevos).
- Excepciones puntuales de semántica (el viejo `#d96570` era salmón y a veces semántico): icono "perfil no encontrado" -> `#F59E0B`; botón "rechazar turno" (gradiente `rose-500`) -> `#F43F5E`.

## 5. Verificación aplicada al cambio
- `tsc --noEmit` OK · `npm run build` OK · `npm test` (1998/1998) OK.
- Barrido final: 0 ocurrencias de colores viejos en `src/`, `index.html`, `public/`, `metadata.json`.
- Chequeo por CDP sobre el build: `body` = `rgb(8,10,18)`, texto = `rgb(248,250,252)`, gradiente computado `#6366F1 → #7C3AED → #06B6D4`, 0 elementos con rgb antiguos.

## 6. Cómo re-aplicar
El mapeo de la sección 3 es la fuente canónica. Para re-aplicarlo sobre cualquier rebase/diff futuro basta hacer replace exacto de cada hex viejo (con lookahead para no cortar códigos más largos) antes de `npx tsx scripts/generate_supabase_sql.ts`-independiente — este cambio no toca SQL.
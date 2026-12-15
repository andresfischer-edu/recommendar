# Catálogo de profesiones y especialidades

Carga idempotente del catálogo externo `/home/andres/Projects/recommend.ar/data/catalogo-profesiones.json` en el proyecto Supabase **dev** `tlqsuskyxwwgqfcoupio`.

## Alcance

El archivo es una **taxonomía**, no un dataset de personas:

- 12 categorías.
- 47 profesiones, con aliases y variantes de género.
- 412 especialidades, con frecuencia de uso.

No se crean profesionales ni `places`. Solo se escriben:

| Destino | Contenido |
| --- | --- |
| `ref_branches` | No se insertan filas nuevas: las 12 categorías se mapean a ramas ya existentes. |
| `ref_professions` | 32 profesiones nuevas (`prof_cat_%`); 15 ya existían por nombre/alias. |
| `ref_specialties` | 412 especialidades nuevas (`spec_cat_%`). |

## Mapeo de categorías

| Categoría del catálogo | Rama destino |
| --- | --- |
| Salud | `br_salud` |
| Legal | `br_legal` |
| Economía | `br_fin` |
| Arquitectura, Construcción | `br_const` |
| Ingeniería, Informática | `br_tec` |
| Inmobiliario | `br_seed200_inmo` |
| Servicios, General | `br_seed200_servicios` |
| Idiomas | `br_edu` |
| Técnico | `br_oficios` |

## Comandos

```bash
npm run seed:catalogo:sql                  # regenera supabase/seed_catalogo_profesiones.sql
npm run seed:catalogo:rest -- --dry-run    # planifica sin escribir
npm run seed:catalogo:rest                 # ejecuta la carga
```

La ruta de origen se puede override con `CATALOGO_PROFESIONES_PATH`:

```bash
CATALOGO_PROFESIONES_PATH=/ruta/otro-catalogo.json npm run seed:catalogo:rest -- --dry-run
```

El archivo por defecto vive **fuera de este repositorio** (`/home/andres/Projects/recommend.ar/data/`), así que no se versiona. Para cargarlo en otro entorno hay que copiarlo primero o pasar la variable.

## Seguridad y variables

El script REST lee `VITE_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` desde `.env`. No imprime la clave; solo el hostname de destino. Por defecto rechaza cualquier proyecto que no sea `tlqsuskyxwwgqfcoupio.supabase.co`; `--force` habilita otro destino y debe usarse con cuidado porque la `service_role` omite RLS.

La ruta SQL (`supabase/seed_catalogo_profesiones.sql`) es alternativa a la REST: asume que `ref_branches` ya tiene los slugs destino y no crea ramas nuevas. En una DB vacía hay que aplicar antes `supabase/schema.sql` y `supabase/seed.sql`.

## Reglas de idempotencia

- Una profesión se considera existente si su nombre, variante de género o cualquier alias coincide después de normalizar (quitar acentos, minúsculas, espacios y variantes `o/a`).
- Una especialidad se considera existente por `(profession_id, nombre normalizado completo)`. Los calificadores entre paréntesis se conservan: `Traduccion Publica (Ingles)` y `Traduccion Publica (Portugues)` son especialidades distintas.
- Los IDs son deterministas: `prof_cat_<id>` y `spec_cat_<id>_<hash>`. Cuando varios nombres colisionaban en el ID base (las cuatro variantes de traducción pública), se agregó un sufijo con el hash del nombre completo.
- El script REST rechaza hosts distintos de `tlqsuskyxwwgqfcoupio` salvo `--force`, al igual que el seed de profesionales.

## Estado verificado en dev

| Consulta | Valor |
| --- | ---: |
| `ref_professions` totales | 59 |
| `ref_professions` con ID `prof_cat_%` | 32 |
| `ref_specialties` totales | 418 |
| `ref_specialties` con ID `spec_cat_%` | 412 |
| Profesiones del catálogo sin match | 0 |
| Especialidades del catálogo faltantes | 0 |
| Especialidades duplicadas por profesión + nombre | 0 |
| Profesiones `prof_cat_%` sin `branch_id` | 0 |

Un segundo `--dry-run` después de la carga devuelve 0 profesiones y 0 especialidades a insertar.

### Verificación rápida

```sql
SELECT count(*) FROM ref_professions WHERE id LIKE 'prof_cat_%';      -- 32
SELECT count(*) FROM ref_specialties WHERE id LIKE 'spec_cat_%';      -- 412
SELECT count(*)
FROM ref_specialties s
JOIN ref_professions p ON p.id = s.profession_id
WHERE s.id LIKE 'spec_cat_%' AND p.branch_id IS NULL;                 -- 0
```

## Incidente resuelto durante la carga

El primer intento insertó las 32 profesiones y 350 especialidades, y falló en las traducciones por un ID duplicado: las cuatro variantes entre paréntesis se normalizaban al mismo nombre. Se corrigió la clave de deduplicación para conservar paréntesis y se desambiguaron los IDs. El reintento insertó las 62 especialidades restantes sin tocar las ya cargadas.

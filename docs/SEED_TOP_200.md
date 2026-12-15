# Seed de 200 profesionales (dataset curado)

Estado: **operativo**. Carga del archivo `data/seed-top-200-profesionales.json` en Supabase.

La taxonomía externa de profesiones/especialidades (`catalogo-profesiones.json`) se carga por separado y se documenta en [CATALOGO_PROFESIONES.md](CATALOGO_PROFESIONES.md).

## Destino

El dataset se cargó en el proyecto **dev** `tlqsuskyxwwgqfcoupio` (`https://tlqsuskyxwwgqfcoupio.supabase.co`), que es el único proyecto referenciado en el repositorio y el que tiene el schema aplicado. El script REST rechaza cualquier otro host salvo que se pase `--force`.

> ⚠️ El JSON contiene datos personales reales (DNI, correos, teléfonos). No ejecutar este seed en producción sin una revisión de consentimiento/privacidad. Tanto `data/seed-top-200-profesionales.json` como `supabase/seed_top_200.sql` están excluidos en `.gitignore` (permanecen solo en local y el SQL se regenera con `npm run seed:top200:sql`).

## Archivos generados

| Archivo | Rol |
| --- | --- |
| `scripts/lib/seedTop200.ts` | Normalización compartida (catálogos, hashes, URLs, aliases). |
| `scripts/generate_seed_top_200_sql.ts` | Genera `supabase/seed_top_200.sql`. |
| `supabase/seed_top_200.sql` | SQL idempotente para pegar en el SQL Editor de Supabase. |
| `scripts/seed_top_200.ts` | Carga por REST/PostgREST con `service_role`. |

Comandos:

```bash
npm run seed:top200:sql                  # regenera el SQL
npm run seed:top200:rest -- --dry-run    # planifica sin escribir
npm run seed:top200:rest                 # ejecuta la carga
npm run seed:top200:rest -- --prune      # además limpia places seed sin dirección
```

## Mapeo de campos

| Campo del JSON | Destino |
| --- | --- |
| `id`, `slug`, `first_name`, `last_name`, `bio` | `persons` |
| `telefono` | `persons.phones` (JSONB, `is_public: true`) |
| `website`, `linkedin`, `instagram`, `facebook`, `x` | `persons.social_links` (JSONB) |
| `provincia`, `lugar_ciudad` | `ref_provinces`, `ref_cities`, `persons.work_address` |
| `profesion` | `ref_professions` + `persons.declared_professions` + `roles` |
| `email`, `email_adicional` | `person_emails` (primaria + opcional pública) |
| `dni` | `person_identities.national_id_hash` (`sha256$…`, **`national_id_raw = NULL`**) |
| `matricula`, `fuente` | `credentials` (`type='certification'`, `verification_status='unverified'`) |
| `lugar_*` | `places` (112 lugares con dirección exacta) + `roles.place_id` |

Solo se crea un `place` cuando **`lugar_trabajo` y `lugar_direccion` están presentes**. Los profesionales sin dirección exacta mantienen su perfil, teléfono y profesión, pero quedan con `roles.place_id = NULL` y no generan un lugar. Hay 113 filas con dirección, que se agrupan en 112 lugares únicos.

Los perfiles se insertan con `profile_status='seeded'`, `origin='seeded'`, `identity_locked=true` y `verification_level=0`: son directorio público, **no** titularidad verificada. Las matrículas quedan como credenciales no verificadas.

## Catálogos

El generador reutiliza catálogos existentes por nombre (`name_es` / `name`) y solo crea los faltantes con IDs deterministas (`prov_seed200_*`, `prof_seed200_*`, `city_seed200_*`). Se agregaron 2 ramas nuevas, 11 provincias, 17 profesiones y 47 ciudades.

`ref_provinces` y `ref_professions` se resuelven por nombre en el SQL con `COALESCE((SELECT id …), '<id fallback>')`, por lo que el mismo archivo funciona aunque la DB ya tenga esos catálogos.

## Idempotencia y migración 0012

- Todas las inserciones usan `ON CONFLICT (id) DO NOTHING` (o `WHERE NOT EXISTS` en catálogos). Reejecutar no duplica filas.
- `--prune` borra únicamente `places` con ID `place_seed200_%` que ya no cumplen el criterio de dirección. No toca lugares demo ni de otros orígenes.
- El SQL agrega `person_emails.confirmed` y `confirmed_at` con `ADD COLUMN IF NOT EXISTS`, porque la DB dev estaba un paso atrás de la migración `0012_person_emails_confirmation.sql`.
- El script REST detecta si esas columnas no existen y omite ambos campos en el upsert, para no depender de aplicar la migración antes del seed.

## Conteos cargados

| Tabla | Filas del seed | Total en la DB dev |
| --- | ---: | ---: |
| `persons` | 200 | 213 |
| `person_emails` | 257 | 264 |
| `person_identities` | 131 | 138 |
| `credentials` | 127 | 131 |
| `places` | 112 | 117 |
| `roles` | 200 | 203 |

La diferencia son los perfiles demo precargados que ya existían en dev. De los 200 roles del seed, 113 tienen `place_id` y 87 quedaron sin lugar por no tener dirección exacta.

## Verificación rápida

```sql
SELECT count(*) FROM persons WHERE id LIKE 'seed_%';              -- 213 (200 nuevos + 13 demo)
SELECT count(*) FROM person_emails WHERE id LIKE 'email_seed_%';  -- 257
SELECT count(*) FROM person_identities WHERE person_id LIKE 'seed_%'; -- 138
SELECT count(*) FROM credentials WHERE id LIKE 'cred_seed_%';     -- 127
SELECT count(*) FROM places WHERE id LIKE 'place_seed200_%';      -- 112
SELECT count(*) FROM roles WHERE id LIKE 'role_seed_%';           -- 200
SELECT count(*) FROM roles WHERE id LIKE 'role_seed_%' AND place_id IS NULL; -- 87
```

El DNI nunca se guarda en claro: todos los hashes empiezan con `sha256$` y usan el mismo namespace (`recommend.ar:identity:`) que `hashIdentitySha256()` en `src/lib/storage.ts`.

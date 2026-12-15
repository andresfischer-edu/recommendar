# Recommend.ar — Configuración de Base de Datos en Supabase

Este directorio contiene la definición completa del esquema de base de datos PostgreSQL, políticas de seguridad Row Level Security (RLS) y el conjunto de datos de prueba para la plataforma **Recommend.ar**.

---

## 📁 Archivos Disponibles

| Archivo | Descripción |
| :--- | :--- |
| **`complete_setup.sql`** | **Recomendado para inicio rápido**. Contiene el esquema completo + extensiones + índices + políticas RLS + datos de prueba en un solo archivo listo para copiar y pegar en el SQL Editor de Supabase. |
| **`schema.sql`** | Solo la estructura de la base de datos (tablas, claves foráneas, restricciones, índices y políticas RLS). |
| **`seed.sql`** | Solo las sentencias `INSERT` con los datos de prueba iniciales (países, profesiones, especialidades, profesionales, lugares, horarios, avales, cotizaciones, etc.). |
| **`migrations/`** | Migraciones incrementales idempotentes para **actualizar una base ya desplegada** sin resetear datos. Se aplican con `npm run db:migrate` (ver abajo). |
| **`diagnostics.sql`** | Diagnóstico read-only: compara la DB desplegada contra el schema esperado (tablas, columnas, RLS, funciones, policies) y devuelve un JSON. Correrlo desde el SQL Editor de Supabase. |

> **Nota:** `schema.sql`, `seed.sql` y `complete_setup.sql` son **generados** por
> `scripts/generate_supabase_sql.ts` (`npm run db:generate`). Toda modificación de
> schema debe editarse primero en el generador y re-ejecutarse; no editar estos
> archivos a mano.

---

## 🚀 Pasos para inicializar en Supabase

### Opción 1: Directo desde el panel web de Supabase (Más rápida)

1. Ingresa a tu proyecto en [Supabase Dashboard](https://supabase.com/dashboard).
2. En el menú lateral izquierdo, haz clic en **SQL Editor**.
3. Haz clic en **New query** (o pega el contenido en una pestaña nueva).
4. Copia y pega todo el contenido de [`supabase/complete_setup.sql`](./complete_setup.sql).
5. Haz clic en **Run** (botón verde).
6. ¡Listo! Todas las tablas, índices, políticas RLS y datos de prueba quedarán cargados de inmediato.

---

### Opción 2: Usando Supabase CLI o PostgreSQL `psql`

Si tienes configurado el CLI de Supabase o la herramienta `psql`:

```bash
# Conexión directa mediante DATABASE_URL
psql "$DATABASE_URL" -f supabase/complete_setup.sql
```

O usando el CLI oficial:

```bash
# Si usas Supabase CLI en local o vinculado:
supabase db reset
```

---

### Opción 3: Migraciones incrementales (base ya desplegada)

Para **actualizar** una base que ya tiene datos, sin resetear nada:

```bash
npm run db:migrate   # npx tsx scripts/apply_migrations.ts
```

- Requiere `DATABASE_URL` real en `.env` (no el placeholder) y **no** borra datos: cada
  archivo de `supabase/migrations/` se aplica en una transacción propia.
- **Usá la cadena del "Session pooler"** (`aws-0-…pooler.supabase.com:5432`, usuario
  `postgres.<ref>`): la "Direct connection" (`db.<ref>.supabase.co`) es solo IPv6 y da
  `timeout expired` desde redes sin ruta IPv6.
- Lleva tracking en la tabla `schema_migrations`: cada migración se marca solo si terminó
  correctamente, por lo que es re-ejecutable sin duplicar trabajo.
- Son idempotentes: columnas/índices con `IF NOT EXISTS` y políticas RLS con guard en
  `pg_policies` dentro de bloques `DO $$` (**PostgreSQL no admite `CREATE POLICY
  IF NOT EXISTS`**, daría error `42601` al aplicarlas por SQL Editor).
- Omite automáticamente la migración legada `0007_identity_disputes.sql` (choca con el
  schema actual: ids `uuid` vs `TEXT`, tabla singular `dispute_audit_log`).
- Para un inicio desde cero (solo DB recién creada / sin datos valiosos):
  ```bash
  npx tsx scripts/run_migrations.ts   # aplica complete_setup.sql (esquema + RLS + seed)
  ```

---

## 🔑 Variables de Entorno Requeridas (.env)

Copia o completa en tu archivo `.env` local las siguientes variables obtenidas desde **Project Settings -> API** en Supabase:

```env
# 1. URL pública del proyecto
VITE_SUPABASE_URL="https://tu-proyecto.supabase.co"

# 2. Llave anónima pública (para operaciones del cliente web respetando RLS)
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6..."

# 3. Llave secreta Service Role (solo para backend / scripts administrativos)
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6..."

# 4. Cadena de conexión directa a PostgreSQL (para migraciones y CLI)
DATABASE_URL="postgresql://postgres:[TU-CONTRASEÑA]@db.tu-proyecto.supabase.co:5432/postgres"
```

---

## 📊 Entidades y Tablas Incluidas

1. **Geográficas y Catálogos**: `ref_countries`, `ref_id_types`, `ref_provinces`, `ref_cities`, `ref_branches`, `ref_professions`, `ref_specialties`.
2. **Establecimientos y Centros**: `places`, `place_verifications`.
3. **Usuarios y Profesionales**: `persons`, `person_identities`, `person_emails`, `person_verification_docs`.
4. **Roles y Horarios**: `roles`, `work_schedules`, `blocked_availabilities`, `credentials`.
5. **Avales de Confianza y Calidad**: `endorsements`, `role_metrics`, `evaluation_requests`.
6. **Turnos y Cotizaciones**: `appointment_requests`, `quote_requests`, `user_connections`.
7. **Seguridad y Auditoría**: `admin_users`, `profile_disputes`, `dispute_audit_logs`.

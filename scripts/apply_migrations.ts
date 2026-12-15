import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Aplica las migraciones de supabase/migrations/*.sql en orden alfabético contra
 * la base de producción indicada por DATABASE_URL. Cada archivo se ejecuta en su
 * propia transacción y solo se marca como aplicado si terminó sin error (tabla
 * schema_migrations). Es incremental: no resetea tablas ni datos, ideal para
 * actualizar una base ya poblada.
 *
 * Uso:
 *   DATABASE_URL="postgresql://..." npx tsx scripts/apply_migrations.ts
 *   npm run db:migrate
 */

async function run() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL no está definida en .env');
    process.exit(1);
  }

  console.log('Conectando a la base de datos...');
  console.log('Target host:', connectionString.split('@')[1]?.split('/')[0]);

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  const migrationsDir = path.join(process.cwd(), 'supabase', 'migrations');
  // Migraciones legadas de un schema anterior que NO se deben aplicar (ver
  // docs/PLAYBOOK_TECNICO.md sección 2): usan uuid para ids de personas (TEXT
  // en el schema actual), la tabla singular dispute_audit_log y policies que
  // comparan uuid contra TEXT. Toda su funcionalidad está cubierta por el
  // schema generado (complete_setup.sql) y por las migraciones 0008+.
  const LEGACY_SKIP = new Set(['0007_identity_disputes.sql']);
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  const skipReport = files.filter((f) => LEGACY_SKIP.has(f));
  if (skipReport.length) {
    console.log('Migraciones legadas omitidas (no compatibles con el schema actual):');
    for (const f of skipReport) console.log(`- [skip] ${f}`);
  }

  if (files.length === 0) {
    console.log('No hay migraciones pendientes en supabase/migrations.');
    process.exit(0);
  }

  try {
    await client.connect();
    console.log('Conexión exitosa a Supabase PostgreSQL.');

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        fname TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    const { rows } = await client.query('SELECT fname FROM schema_migrations;');
    const applied = new Set(rows.map((r: { fname: string }) => r.fname));

    let executed = 0;
    let skipped = 0;

    for (const file of files) {
      if (LEGACY_SKIP.has(file)) {
        skipped += 1;
        continue;
      }
      if (applied.has(file)) {
        console.log(`- [skip] ${file}`);
        skipped += 1;
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
      console.log(`- [run ] ${file} (${Math.round(sql.length / 1024)} KB)`);
      try {
        await client.query('BEGIN;');
        await client.query(sql);
        await client.query('COMMIT;');
      } catch (err: any) {
        await client.query('ROLLBACK;').catch(() => undefined);
        console.error(`\nFALLO en ${file}:`, err.message);
        if (err.detail) console.error('Detail:', err.detail);
        if (err.hint) console.error('Hint:', err.hint);
        process.exit(1);
      }

      await client.query('INSERT INTO schema_migrations (fname) VALUES ($1);', [file]);
      executed += 1;
    }

    console.log(`\nResumen: ${executed} aplicada(s), ${skipped} ya aplicada(s).`);

    const verifyTables = ['ref_professions', 'place_verifications', 'premium_requests', 'privacy_deletion_requests', 'places', 'persons', 'person_emails', 'credentials'];
    console.log('\n--- VERIFICACIÓN DE TABLAS CLAVE ---');
    for (const table of verifyTables) {
      const res = await client.query(`SELECT count(*) FROM ${table};`);
      console.log(`- Table ${table.padEnd(22)}: ${res.rows[0].count} rows`);
    }
    console.log('-------------------------------------\n');
  } catch (err: any) {
    console.error('Error durante la migración:', err.message);
    if (err.detail) console.error('Detail:', err.detail);
    if (err.hint) console.error('Hint:', err.hint);
    if (/@db\.[a-z0-9]+\.supabase\.co/i.test(connectionString)) {
      console.error(
        '\n[Guía IPv4 / Pooler] Tu DATABASE_URL apunta al host directo (@db.<ref>.supabase.co), que solo resuelve por IPv6.\n' +
          'Usá la cadena del Session pooler (IPv4, aws-0-<region>.pooler.supabase.com:5432, usuario postgres.<ref>) para reconciliar schema_migrations (0008->0014).'
      );
    }
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
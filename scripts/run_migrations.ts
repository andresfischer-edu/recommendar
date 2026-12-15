import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

async function run() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL is not set in .env');
    process.exit(1);
  }

  console.log('Connecting to database...');
  console.log('Target host:', connectionString.split('@')[1]?.split('/')[0]);

  const client = new Client({
    connectionString,
    ssl: {
      rejectUnauthorized: false,
    },
    connectionTimeoutMillis: 15000,
  });

  try {
    await client.connect();
    console.log('Successfully connected to Supabase PostgreSQL database!');

    const sqlPath = path.join(process.cwd(), 'supabase', 'complete_setup.sql');
    console.log('Reading SQL script from:', sqlPath);
    const sql = fs.readFileSync(sqlPath, 'utf-8');

    console.log(`Executing SQL script (${Math.round(sql.length / 1024)} KB)...`);
    const startTime = Date.now();
    await client.query(sql);
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`SQL migration and seed executed successfully in ${elapsed}s!`);

    // Verify row counts in key tables
    const tables = [
      'ref_countries',
      'ref_branches',
      'ref_professions',
      'places',
      'persons',
      'roles',
      'endorsements',
      'appointment_requests',
      'quote_requests',
      'premium_requests',
    ];

    console.log('\n--- VERIFICATION OF CREATED TABLES AND ROWS ---');
    for (const table of tables) {
      const res = await client.query(`SELECT count(*) FROM ${table};`);
      console.log(`- Table ${table.padEnd(22)}: ${res.rows[0].count} rows`);
    }
    console.log('------------------------------------------------\n');

  } catch (err: any) {
    console.error('Error during migration:', err.message);
    if (err.detail) console.error('Detail:', err.detail);
    if (err.hint) console.error('Hint:', err.hint);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();

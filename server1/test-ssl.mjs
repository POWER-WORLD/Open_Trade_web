import dns from 'node:dns';
dns.setDefaultResultOrder('verbatim');

import pg from 'pg';
const { Pool } = pg;

const tests = [
  { name: 'verify-full', url: 'postgresql://neondb_owner:npg_0m7iARZvepfn@ep-lingering-dust-aigrke3a.c-4.us-east-1.aws.neon.tech/neondb?sslmode=verify-full' },
  { name: 'libpqcompat', url: 'postgresql://neondb_owner:npg_0m7iARZvepfn@ep-lingering-dust-aigrke3a.c-4.us-east-1.aws.neon.tech/neondb?uselibpqcompat=true&sslmode=require' },
  { name: 'ssl-rejectUnauthorized-false', url: 'postgresql://neondb_owner:npg_0m7iARZvepfn@ep-lingering-dust-aigrke3a.c-4.us-east-1.aws.neon.tech/neondb', ssl: { rejectUnauthorized: false } }
];

async function run() {
  for (const t of tests) {
    console.log(`Testing ${t.name}...`);
    const p = new Pool({
      connectionString: t.url,
      ssl: t.ssl,
      connectionTimeoutMillis: 15000
    });
    const start = Date.now();
    try {
      const c = await p.connect();
      console.log(`Success with ${t.name} in ${Date.now() - start}ms!`);
      c.release();
      await p.end();
      break;
    } catch (e) {
      console.log(`Failed ${t.name} in ${Date.now() - start}ms:`, e.message);
      await p.end();
    }
  }
  process.exit(0);
}

run();

// Loads the demo provider, its tech and its office into a database.
//
//   npm run seed -- local "Demo Heating & Air" you@example.com you+office@example.com
//   npm run seed -- demo  "Demo Heating & Air" you@example.com you+office@example.com
//
// The addresses are typed here and never stored in the repository.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { demoSeedSql } from "./seed-sql.ts";

const [target, providerName, techEmail, officeEmail] = process.argv.slice(2);
if (!["local", "demo"].includes(target) || !providerName || !techEmail || !officeEmail) {
  console.error('Usage: npm run seed -- <local|demo> "<provider name>" <tech email> <office email>');
  process.exit(1);
}

const sql = demoSeedSql(
  { providerName, techEmail, officeEmail },
  { tech: crypto.randomUUID(), office: crypto.randomUUID() },
  Date.now(),
);

const folder = mkdtempSync(path.join(tmpdir(), "seed-"));
const file = path.join(folder, "seed.sql");
writeFileSync(file, sql);
try {
  const where = target === "local" ? ["--local"] : ["--env", "demo", "--remote"];
  execFileSync("npx", ["wrangler", "d1", "execute", "DB", ...where, "--file", file], { stdio: "inherit" });
  console.log(`Loaded "${providerName}" with its tech and office into the ${target} database.`);
} finally {
  rmSync(folder, { recursive: true });
}

import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import Database from "better-sqlite3";

const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
const databaseFile = databaseUrl.startsWith("file:")
  ? databaseUrl.slice("file:".length)
  : databaseUrl;
const databasePath = resolve(process.cwd(), databaseFile);

mkdirSync(dirname(databasePath), { recursive: true });

const db = new Database(databasePath);

db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS prompt_templates (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    scenario TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_prompt_templates_scenario
    ON prompt_templates (scenario);

  CREATE TABLE IF NOT EXISTS test_cases (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    user_input TEXT NOT NULL,
    expected_keywords TEXT NOT NULL,
    scenario TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_test_cases_scenario
    ON test_cases (scenario);

  CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY NOT NULL,
    prompt_template_id TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending', 'completed')),
    provider TEXT NOT NULL,
    total_cases INTEGER NOT NULL,
    passed_cases INTEGER NOT NULL,
    average_score REAL NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prompt_template_id) REFERENCES prompt_templates(id) ON DELETE RESTRICT
  );

  CREATE INDEX IF NOT EXISTS idx_runs_prompt_template_id
    ON runs (prompt_template_id);

  CREATE TABLE IF NOT EXISTS run_items (
    id TEXT PRIMARY KEY NOT NULL,
    run_id TEXT NOT NULL,
    test_case_id TEXT NOT NULL,
    output_text TEXT NOT NULL,
    score INTEGER NOT NULL,
    passed INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (run_id) REFERENCES runs(id) ON DELETE CASCADE,
    FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE RESTRICT
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_run_items_run_case_unique
    ON run_items (run_id, test_case_id);

  CREATE INDEX IF NOT EXISTS idx_run_items_run_id
    ON run_items (run_id);

  CREATE INDEX IF NOT EXISTS idx_run_items_test_case_id
    ON run_items (test_case_id);
`);

db.close();

console.log(`SQLite schema ensured at ${databasePath}`);

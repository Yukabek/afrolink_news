import { loadConfig } from "../config/env";
import { createPool } from "../db/pool";
import { PostgresAnalyticsRepository } from "../repositories/postgres";
import { AnalyticsQueue } from "../services/analyticsQueue";

function defaultDayIso(): string {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return yesterday.toISOString().slice(0, 10);
}

async function main() {
  const config = loadConfig();
  const dayIso = process.argv[2] ?? defaultDayIso();

  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL is required to process analytics.");
  }

  const pool = createPool(config.databaseUrl);
  const queue = new AnalyticsQueue(new PostgresAnalyticsRepository(pool));

  try {
    const affectedArticles = await queue.enqueueDailyAggregation(dayIso);
    console.log(`Aggregated ${affectedArticles} article(s) for ${dayIso} using GMT.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { loadConfig } from "./config/env";
import { createPool } from "./db/pool";
import { createApp } from "./app";
import { createPgRepositories } from "./repositories/postgres";

async function main() {
  const config = loadConfig();

  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL is required to start the API server.");
  }

  const pool = createPool(config.databaseUrl);
  const app = createApp({
    repositories: createPgRepositories(pool),
    config
  });

  app.listen(config.port, () => {
    console.log(`Afrolink News API listening on port ${config.port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

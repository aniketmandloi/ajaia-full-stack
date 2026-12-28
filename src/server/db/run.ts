import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "./index";
import { seed } from "./seed";

async function run() {
  const database = db();
  try {
    if (process.argv[2] === "migrate") {
      await migrate(database, { migrationsFolder: "drizzle" });
    } else if (process.argv[2] === "seed") {
      await seed(database);
    }
  } finally {
    await database.$client.end();
  }
}

void run();

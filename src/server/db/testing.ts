import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll } from "vitest";
import { seed } from "./seed";

export const database = drizzle(new PGlite());

beforeAll(async () => {
  await migrate(database, { migrationsFolder: "drizzle" });
  await seed(database);
}, 30000);

afterAll(() => database.$client.close());

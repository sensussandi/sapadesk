import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://sapadesk:sapadesk@localhost:5432/sapadesk",
  },
  verbose: true,
  strict: false,
});

import { config } from "dotenv";
import { fileURLToPath } from "node:url";

config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });

const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;
if (!databaseUrl || !jwtSecret || jwtSecret.length < 32) {
  throw new Error(
    "Set DATABASE_URL and a JWT_SECRET of at least 32 characters",
  );
}

export const env = {
  databaseUrl,
  jwtSecret,
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:5173",
  port: Number(process.env.PORT) || 4000,
  production: process.env.NODE_ENV === "production",
};

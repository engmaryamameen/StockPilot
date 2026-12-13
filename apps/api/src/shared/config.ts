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

const mailProvider = process.env.MAIL_PROVIDER || "link";
if (mailProvider !== "link" && mailProvider !== "smtp") {
  throw new Error("MAIL_PROVIDER must be link or smtp");
}
const smtpPort = Number(process.env.SMTP_PORT || 587);
if (
  mailProvider === "smtp" &&
  (!process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASSWORD ||
    !process.env.MAIL_FROM_ADDRESS ||
    !Number.isInteger(smtpPort) ||
    smtpPort < 1 ||
    smtpPort > 65535)
) {
  throw new Error(
    "Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and MAIL_FROM_ADDRESS",
  );
}
if (process.env.NODE_ENV === "production" && mailProvider !== "smtp") {
  throw new Error("Production staff invitations require MAIL_PROVIDER=smtp");
}

export const env = {
  databaseUrl,
  jwtSecret,
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:5173",
  port: Number(process.env.PORT) || 4000,
  production: process.env.NODE_ENV === "production",
  mailProvider,
  mailFromAddress: process.env.MAIL_FROM_ADDRESS || "",
  smtp:
    mailProvider === "smtp"
      ? {
          host: process.env.SMTP_HOST!,
          port: smtpPort,
          user: process.env.SMTP_USER!,
          password: process.env.SMTP_PASSWORD!,
        }
      : null,
};

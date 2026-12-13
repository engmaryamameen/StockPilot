import nodemailer from "nodemailer";
import { env } from "./config.js";

const transport = env.smtp
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      requireTLS: env.smtp.port !== 465,
      auth: { user: env.smtp.user, pass: env.smtp.password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    })
  : null;

export async function sendMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  if (!transport) return false;
  const result = await transport.sendMail({
    from: env.mailFromAddress,
    ...message,
  });
  if (!result.accepted.includes(message.to)) {
    throw new Error("SMTP did not accept the invitation recipient");
  }
  return true;
}

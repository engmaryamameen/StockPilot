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

export async function sendInvitationEmail(
  to: string,
  shopName: string,
  inviteUrl: string,
): Promise<boolean> {
  if (!transport) return false;
  const result = await transport.sendMail({
    from: env.mailFromAddress,
    to,
    subject: `You're invited to ${shopName} on StockPilot`,
    text: [
      `${shopName} has invited you to join their StockPilot team.`,
      "",
      "Accept your invitation:",
      inviteUrl,
      "",
      "This link expires in 7 days. If you weren't expecting this invitation, you can ignore this email.",
    ].join("\n"),
  });
  if (!result.accepted.includes(to)) {
    throw new Error("SMTP did not accept the invitation recipient");
  }
  return true;
}

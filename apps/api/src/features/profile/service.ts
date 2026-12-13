import bcrypt from "bcryptjs";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import sharp from "sharp";
import { pool, transaction } from "../../shared/db.js";
import { env } from "../../shared/config.js";
import { HttpError } from "../../shared/http.js";
import { sendMail } from "../../shared/mail.js";

type Purpose = "password" | "email";
type Verification = {
  code_hash: string;
  pending_email: string | null;
  attempts: number;
};

const digest = (userId: string, purpose: Purpose, code: string) =>
  createHmac("sha256", env.jwtSecret)
    .update(`${userId}:${purpose}:${code}`)
    .digest("hex");

export async function getProfile(userId: string) {
  const result = await pool.query<{
    name: string;
    email: string;
    avatar_updated_at: Date | null;
    has_avatar: boolean;
  }>(
    "SELECT name,email,avatar_updated_at,avatar_bytes IS NOT NULL AS has_avatar FROM users WHERE id=$1 AND deactivated_at IS NULL",
    [userId],
  );
  if (!result.rowCount) throw new HttpError(401, "Sign in to continue");
  return {
    name: result.rows[0].name,
    email: result.rows[0].email,
    avatarVersion: result.rows[0].has_avatar
      ? (result.rows[0].avatar_updated_at?.getTime() ?? null)
      : null,
  };
}

export async function updateName(userId: string, name: string) {
  await pool.query("UPDATE users SET name=$2 WHERE id=$1", [userId, name]);
  return getProfile(userId);
}

export async function getAvatar(userId: string) {
  const result = await pool.query<{
    avatar_bytes: Buffer | null;
    avatar_type: string | null;
  }>("SELECT avatar_bytes,avatar_type FROM users WHERE id=$1", [userId]);
  if (!result.rows[0]?.avatar_bytes || !result.rows[0].avatar_type)
    throw new HttpError(404, "No profile photo");
  return result.rows[0] as { avatar_bytes: Buffer; avatar_type: string };
}

export async function saveAvatar(userId: string, bytes: Buffer, type: string) {
  const signatures: Record<string, (bytes: Buffer) => boolean> = {
    "image/jpeg": (file) =>
      file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
    "image/png": (file) =>
      file.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
    "image/webp": (file) =>
      file.toString("ascii", 0, 4) === "RIFF" &&
      file.toString("ascii", 8, 12) === "WEBP",
  };
  if (
    !Buffer.isBuffer(bytes) ||
    !bytes.length ||
    bytes.length > 2 * 1024 * 1024 ||
    !signatures[type]?.(bytes)
  )
    throw new HttpError(400, "Choose a JPEG, PNG, or WebP image under 2 MB");
  let optimized: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 20_000_000 });
    const metadata = await image.metadata();
    if (metadata.mediaType !== type || !metadata.width || !metadata.height)
      throw new Error("Invalid image");
    optimized = await image
      .rotate()
      .resize(256, 256, { fit: "cover" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new HttpError(
      400,
      "Image could not be read. Choose a valid JPEG, PNG, or WebP file",
    );
  }
  await pool.query(
    "UPDATE users SET avatar_bytes=$2,avatar_type=$3,avatar_updated_at=now() WHERE id=$1",
    [userId, optimized, "image/webp"],
  );
  return getProfile(userId);
}

export async function removeAvatar(userId: string) {
  await pool.query(
    "UPDATE users SET avatar_bytes=NULL,avatar_type=NULL,avatar_updated_at=now() WHERE id=$1",
    [userId],
  );
  return getProfile(userId);
}

export async function requestVerification(
  userId: string,
  purpose: Purpose,
  pendingEmail?: string,
  currentPassword?: string,
) {
  const profile = await getProfile(userId);
  const recipient = purpose === "email" ? pendingEmail! : profile.email;
  if (
    purpose === "email" &&
    recipient.toLowerCase() === profile.email.toLowerCase()
  )
    throw new HttpError(400, "Enter a different email address");
  if (purpose === "email") {
    const result = await pool.query<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id=$1",
      [userId],
    );
    if (
      !currentPassword ||
      !(await bcrypt.compare(currentPassword, result.rows[0].password_hash))
    )
      throw new HttpError(401, "Current password is incorrect");
  }
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const codeHash = digest(userId, purpose, code);
  const result = await pool.query(
    `INSERT INTO account_verifications(user_id,purpose,code_hash,pending_email,expires_at)
     VALUES($1,$2,$3,$4,now()+interval '10 minutes')
     ON CONFLICT(user_id,purpose) DO UPDATE SET code_hash=$3,pending_email=$4,attempts=0,
       expires_at=now()+interval '10 minutes',requested_at=now()
     WHERE account_verifications.requested_at < now()-interval '60 seconds'
     RETURNING user_id`,
    [userId, purpose, codeHash, pendingEmail ?? null],
  );
  if (!result.rowCount)
    throw new HttpError(
      429,
      "Please wait a minute before requesting another code",
    );
  try {
    await sendMail({
      to: recipient,
      subject:
        purpose === "email"
          ? "Confirm your StockPilot email"
          : "Verify your StockPilot password change",
      text: `Your StockPilot verification code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
      html: `<div style="background:#f3f7f4;padding:32px 16px;font-family:Arial,sans-serif;color:#1c2b29"><div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;overflow:hidden"><div style="background:#176d58;color:#fff;padding:24px 32px;font-size:22px;font-weight:700">StockPilot</div><div style="padding:28px 32px"><h1 style="font-size:24px;margin:0 0 12px">Verify your ${purpose === "email" ? "email address" : "password change"}</h1><p>Enter this code in your profile. It expires in 10 minutes.</p><p style="font-size:32px;letter-spacing:7px;font-weight:700;color:#176d58">${code}</p><p style="font-size:13px;color:#62716d">If you didn’t request this, you can ignore this email.</p></div></div></div>`,
    });
  } catch {
    await pool.query(
      "DELETE FROM account_verifications WHERE user_id=$1 AND purpose=$2 AND code_hash=$3",
      [userId, purpose, codeHash],
    );
    throw new HttpError(
      502,
      "Verification email could not be sent. Please try again.",
    );
  }
  // Local link mode has no email transport; expose the code only outside production.
  return env.mailProvider === "link" && !env.production
    ? { developmentCode: code }
    : {};
}

async function consumeVerification(
  client: PoolClient,
  userId: string,
  purpose: Purpose,
  code: string,
) {
  const result = await client.query<Verification>(
    "SELECT code_hash,pending_email,attempts FROM account_verifications WHERE user_id=$1 AND purpose=$2 AND expires_at>now() FOR UPDATE",
    [userId, purpose],
  );
  const verification = result.rows[0];
  if (!verification || verification.attempts >= 5)
    throw new HttpError(400, "Verification code is invalid or expired");
  const actual = Buffer.from(verification.code_hash, "hex");
  const expected = Buffer.from(digest(userId, purpose, code), "hex");
  if (!timingSafeEqual(actual, expected)) {
    await client.query(
      "UPDATE account_verifications SET attempts=attempts+1 WHERE user_id=$1 AND purpose=$2",
      [userId, purpose],
    );
    return null;
  }
  await client.query(
    "DELETE FROM account_verifications WHERE user_id=$1 AND purpose=$2",
    [userId, purpose],
  );
  return verification;
}

export async function changePassword(
  userId: string,
  code: string,
  password: string,
) {
  const hash = await bcrypt.hash(password, 12);
  const version = await transaction(async (client) => {
    const verified = await consumeVerification(
      client,
      userId,
      "password",
      code,
    );
    if (!verified) return null;
    const result = await client.query<{ auth_version: number }>(
      "UPDATE users SET password_hash=$2,auth_version=auth_version+1 WHERE id=$1 RETURNING auth_version",
      [userId, hash],
    );
    await client.query("DELETE FROM account_verifications WHERE user_id=$1", [
      userId,
    ]);
    return result.rows[0].auth_version;
  });
  if (version === null)
    throw new HttpError(400, "Verification code is invalid or expired");
  return version;
}

export async function changeEmail(userId: string, code: string) {
  const changed = await transaction(async (client) => {
    const verified = await consumeVerification(client, userId, "email", code);
    if (!verified) return false;
    await client.query("UPDATE users SET email=$2 WHERE id=$1", [
      userId,
      verified.pending_email,
    ]);
    return true;
  });
  if (!changed)
    throw new HttpError(400, "Verification code is invalid or expired");
  return getProfile(userId);
}

export async function deactivateAccount(userId: string, password: string) {
  const result = await pool.query<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id=$1 AND deactivated_at IS NULL",
    [userId],
  );
  if (
    !result.rowCount ||
    !(await bcrypt.compare(password, result.rows[0].password_hash))
  )
    throw new HttpError(401, "Password is incorrect");
  await pool.query(
    "UPDATE users SET deactivated_at=now(),auth_version=auth_version+1 WHERE id=$1 AND deactivated_at IS NULL",
    [userId],
  );
}

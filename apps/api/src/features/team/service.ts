import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import type { z } from "zod";
import { pool, transaction } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";
import { env } from "../../shared/config.js";
import type { Actor } from "../../shared/session.js";
import { sendMail } from "../../shared/mail.js";
import { invitationEmail } from "./invitationEmail.js";
import { acceptInput, accessInput, invitationInput } from "./schema.js";

type AcceptInput = z.infer<typeof acceptInput>;
type Invitation = {
  id: string;
  shop_id: string;
  email: string;
  permissions: string[];
};
const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function listStaff(shopId: string) {
  const result = await pool.query<{
    id: string;
    name: string;
    email: string;
    role: "owner" | "staff";
    active: boolean;
    permissions: string[];
    avatar_updated_at: Date | null;
    has_avatar: boolean;
  }>(
    "SELECT u.id,u.name,u.email,m.role,m.active,m.permissions,u.avatar_updated_at,u.avatar_bytes IS NOT NULL AS has_avatar FROM shop_memberships m JOIN users u ON u.id=m.user_id WHERE m.shop_id=$1 ORDER BY m.role,u.name",
    [shopId],
  );
  return result.rows.map(({ avatar_updated_at, has_avatar, ...member }) => ({
    ...member,
    avatarVersion: has_avatar ? (avatar_updated_at?.getTime() ?? null) : null,
  }));
}

export async function getStaffAvatar(shopId: string, userId: string) {
  const result = await pool.query<{
    avatar_bytes: Buffer | null;
    avatar_type: string | null;
  }>(
    "SELECT u.avatar_bytes,u.avatar_type FROM shop_memberships m JOIN users u ON u.id=m.user_id WHERE m.shop_id=$1 AND m.user_id=$2",
    [shopId, userId],
  );
  const avatar = result.rows[0];
  if (!avatar?.avatar_bytes || !avatar.avatar_type)
    throw new HttpError(404, "No team profile photo");
  return { bytes: avatar.avatar_bytes, type: avatar.avatar_type };
}

export async function listPendingInvitations(shopId: string) {
  const result = await pool.query(
    `SELECT id,email,created_at,expires_at FROM (
       SELECT DISTINCT ON (lower(i.email)) i.id,i.email,i.created_at,i.expires_at
       FROM invitations i
       WHERE i.shop_id=$1 AND i.accepted_at IS NULL AND i.expires_at>now()
         AND NOT EXISTS (
           SELECT 1 FROM shop_memberships m JOIN users u ON u.id=m.user_id
           WHERE m.shop_id=i.shop_id AND lower(u.email)=lower(i.email)
         )
       ORDER BY lower(i.email),i.created_at DESC,i.id DESC
     ) latest ORDER BY created_at DESC`,
    [shopId],
  );
  return result.rows;
}

export async function createInvitation(
  actor: Actor,
  input: z.infer<typeof invitationInput>,
): Promise<{ inviteUrl: string; emailSent: boolean }> {
  const token = randomBytes(32).toString("hex");
  const result = await pool.query<{ id: string }>(
    "INSERT INTO invitations(shop_id,email,token_hash,expires_at,created_by,permissions) VALUES($1,$2,$3,now()+interval '7 days',$4,$5) RETURNING id",
    [actor.shopId, input.email, hashToken(token), actor.id, input.permissions],
  );
  const inviteUrl = `${env.webOrigin}/?invite=${token}`;
  try {
    const emailSent = await sendMail({
      to: input.email,
      ...invitationEmail(actor.shopName, inviteUrl),
    });
    return { inviteUrl, emailSent };
  } catch {
    await pool.query("DELETE FROM invitations WHERE id=$1", [
      result.rows[0].id,
    ]);
    throw new HttpError(
      502,
      "Invitation email could not be sent. Please try again.",
    );
  }
}

export async function acceptInvitation(input: AcceptInput) {
  return transaction(async (client) => {
    const invitation = await client.query<Invitation>(
      "SELECT id,shop_id,email,permissions FROM invitations WHERE token_hash=$1 AND accepted_at IS NULL AND expires_at>now() FOR UPDATE",
      [hashToken(input.token)],
    );
    if (!invitation.rowCount)
      throw new HttpError(404, "Invite is invalid or expired");
    const invite = invitation.rows[0];
    const existing = await client.query("SELECT id FROM users WHERE email=$1", [
      invite.email,
    ]);
    if (existing.rowCount)
      throw new HttpError(
        409,
        "This email already has an account; ask the owner for help",
      );
    const hash = await bcrypt.hash(input.password, 12);
    const user = await client.query<{ id: string }>(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id",
      [input.name, invite.email, hash],
    );
    await client.query(
      "INSERT INTO shop_memberships(shop_id,user_id,role,permissions) VALUES($1,$2,'staff',$3)",
      [invite.shop_id, user.rows[0].id, invite.permissions],
    );
    await client.query("UPDATE invitations SET accepted_at=now() WHERE id=$1", [
      invite.id,
    ]);
    return { userId: user.rows[0].id, shopId: invite.shop_id };
  });
}

export async function setStaffAccess(
  actor: Actor,
  userId: string,
  input: z.infer<typeof accessInput>,
) {
  const result = await pool.query(
    "UPDATE shop_memberships SET active=COALESCE($3,active),permissions=COALESCE($4,permissions) WHERE shop_id=$1 AND user_id=$2 AND role='staff' RETURNING user_id,active,permissions",
    [actor.shopId, userId, input.active ?? null, input.permissions ?? null],
  );
  if (!result.rowCount) throw new HttpError(404, "Staff account not found");
  return result.rows[0];
}

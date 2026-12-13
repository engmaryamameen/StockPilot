import express, { Router } from "express";
import { z } from "zod";
import { asyncRoute } from "../../shared/http.js";
import { actor, setSessionCookie } from "../../shared/session.js";
import {
  changeEmail,
  changePassword,
  deactivateAccount,
  getAvatar,
  getProfile,
  removeAvatar,
  requestVerification,
  saveAvatar,
  updateName,
} from "./service.js";

export const router = Router();
const nameInput = z.object({ name: z.string().trim().min(1).max(120) });
const verificationInput = z
  .object({
    purpose: z.enum(["password", "email"]),
    email: z
      .email()
      .transform((value) => value.toLowerCase())
      .optional(),
    currentPassword: z.string().min(1).optional(),
  })
  .refine((value) => value.purpose !== "email" || !!value.email, {
    message: "Enter the new email address",
    path: ["email"],
  })
  .refine((value) => value.purpose !== "email" || !!value.currentPassword, {
    message: "Enter your current password",
    path: ["currentPassword"],
  });
const codeInput = z.string().regex(/^\d{6}$/, "Enter the six-digit code");
const passwordInput = z.object({
  code: codeInput,
  password: z.string().min(8).max(200),
});
const emailInput = z.object({ code: codeInput });
const deactivateInput = z.object({ password: z.string().min(1) });

router.get(
  "/api/profile",
  asyncRoute(async (request, response) => {
    response.json(await getProfile(actor(request).id));
  }),
);
router.patch(
  "/api/profile",
  asyncRoute(async (request, response) => {
    response.json(
      await updateName(actor(request).id, nameInput.parse(request.body).name),
    );
  }),
);
router.get(
  "/api/profile/avatar",
  asyncRoute(async (request, response) => {
    const avatar = await getAvatar(actor(request).id);
    response.set("Cache-Control", "private, no-store");
    response.type(avatar.avatar_type).send(avatar.avatar_bytes);
  }),
);
router.put(
  "/api/profile/avatar",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "2mb",
  }),
  asyncRoute(async (request, response) => {
    response.json(
      await saveAvatar(
        actor(request).id,
        request.body as Buffer,
        request.headers["content-type"] || "",
      ),
    );
  }),
);
router.delete(
  "/api/profile/avatar",
  asyncRoute(async (request, response) => {
    response.json(await removeAvatar(actor(request).id));
  }),
);
router.post(
  "/api/profile/verification",
  asyncRoute(async (request, response) => {
    const input = verificationInput.parse(request.body);
    response.json(
      await requestVerification(
        actor(request).id,
        input.purpose,
        input.email,
        input.currentPassword,
      ),
    );
  }),
);
router.post(
  "/api/profile/password",
  asyncRoute(async (request, response) => {
    const current = actor(request);
    const input = passwordInput.parse(request.body);
    const authVersion = await changePassword(
      current.id,
      input.code,
      input.password,
    );
    setSessionCookie(response, current.id, current.shopId, authVersion);
    response.json({ ok: true });
  }),
);
router.post(
  "/api/profile/email",
  asyncRoute(async (request, response) => {
    response.json(
      await changeEmail(actor(request).id, emailInput.parse(request.body).code),
    );
  }),
);
router.post(
  "/api/profile/deactivate",
  asyncRoute(async (request, response) => {
    await deactivateAccount(
      actor(request).id,
      deactivateInput.parse(request.body).password,
    );
    response.clearCookie("stockpilot", { path: "/" });
    response.json({ ok: true });
  }),
);

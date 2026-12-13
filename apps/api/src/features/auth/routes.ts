import { Router } from "express";
import { asyncRoute } from "../../shared/http.js";
import { actor, setSessionCookie } from "../../shared/session.js";
import { loginInput, registerInput } from "./schema.js";
import { login, registerOwner } from "./service.js";
import { authRateLimit } from "./rateLimit.js";

export const router = Router();

router.post(
  "/api/auth/register",
  authRateLimit("register"),
  asyncRoute(async (request, response) => {
    const session = await registerOwner(registerInput.parse(request.body));
    setSessionCookie(response, session.userId, session.shopId);
    response.status(201).json({ ok: true });
  }),
);
router.post(
  "/api/auth/login",
  authRateLimit("login"),
  asyncRoute(async (request, response) => {
    const session = await login(loginInput.parse(request.body));
    setSessionCookie(
      response,
      session.userId,
      session.shopId,
      session.authVersion,
    );
    response.json({ ok: true });
  }),
);
router.post("/api/auth/logout", (_request, response) => {
  response.clearCookie("stockpilot", { path: "/" });
  response.json({ ok: true });
});
router.get(
  "/api/me",
  asyncRoute(async (request, response) => response.json(actor(request))),
);

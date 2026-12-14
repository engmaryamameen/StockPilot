import { Router } from "express";
import { asyncRoute, uuid } from "../../shared/http.js";
import { owner, setSessionCookie } from "../../shared/session.js";
import { acceptInput, accessInput, invitationInput } from "./schema.js";
import {
  acceptInvitation,
  createInvitation,
  getStaffAvatar,
  listPendingInvitations,
  listStaff,
  setStaffAccess,
} from "./service.js";

export const router = Router();

router.get(
  "/api/staff",
  asyncRoute(async (request, response) => {
    response.json(await listStaff(owner(request).shopId));
  }),
);
router.get(
  "/api/staff/:id/avatar",
  asyncRoute(async (request, response) => {
    const avatar = await getStaffAvatar(
      owner(request).shopId,
      uuid.parse(request.params.id),
    );
    response.set("Cache-Control", "private, no-store");
    response.type(avatar.type).send(avatar.bytes);
  }),
);
router.get(
  "/api/invitations",
  asyncRoute(async (request, response) => {
    response.json(await listPendingInvitations(owner(request).shopId));
  }),
);
router.post(
  "/api/invitations",
  asyncRoute(async (request, response) => {
    const invitation = await createInvitation(
      owner(request),
      invitationInput.parse(request.body),
    );
    response.status(201).json(invitation);
  }),
);
router.post(
  "/api/invitations/accept",
  asyncRoute(async (request, response) => {
    const session = await acceptInvitation(acceptInput.parse(request.body));
    setSessionCookie(response, session.userId, session.shopId);
    response.status(201).json({ ok: true });
  }),
);
router.patch(
  "/api/staff/:id",
  asyncRoute(async (request, response) => {
    response.json(
      await setStaffAccess(
        owner(request),
        uuid.parse(request.params.id),
        accessInput.parse(request.body),
      ),
    );
  }),
);

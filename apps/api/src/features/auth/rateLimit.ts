import { createHmac } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { pool } from "../../shared/db.js";
import { env } from "../../shared/config.js";

type Rule = {
  scope: string;
  identity: string;
  max: number;
  windowMinutes: number;
};
let lastCleanup = 0;

function key(scope: string, identity: string) {
  const testRun =
    process.env.NODE_ENV === "test" ? process.env.TEST_RUN_ID || "" : "";
  return createHmac("sha256", env.jwtSecret)
    .update(`${testRun}:${scope}:${identity}`)
    .digest("hex");
}

async function check(rule: Rule) {
  const result = await pool.query<{ attempts: number; retry_after: number }>(
    `INSERT INTO auth_rate_limits(key_hash, attempts, window_started_at)
     VALUES($1, 1, now())
     ON CONFLICT(key_hash) DO UPDATE SET
       attempts = CASE WHEN auth_rate_limits.window_started_at < now() - ($2::int * interval '1 minute')
         THEN 1 ELSE auth_rate_limits.attempts + 1 END,
       window_started_at = CASE WHEN auth_rate_limits.window_started_at < now() - ($2::int * interval '1 minute')
         THEN now() ELSE auth_rate_limits.window_started_at END
     RETURNING attempts,
       GREATEST(1, CEIL(EXTRACT(EPOCH FROM (window_started_at + ($2::int * interval '1 minute') - now())))::int) AS retry_after`,
    [key(rule.scope, rule.identity), rule.windowMinutes],
  );
  return {
    blocked: result.rows[0].attempts > rule.max,
    retryAfter: result.rows[0].retry_after,
  };
}

export function authRateLimit(action: "login" | "register") {
  return async (request: Request, response: Response, next: NextFunction) => {
    try {
      if (Date.now() - lastCleanup > 60 * 60 * 1000) {
        lastCleanup = Date.now();
        await pool.query(
          "DELETE FROM auth_rate_limits WHERE window_started_at < now() - interval '2 hours'",
        );
      }
      const email =
        typeof request.body?.email === "string"
          ? request.body.email.trim().toLowerCase().slice(0, 254)
          : "";
      const rules: Rule[] = [
        {
          scope: `${action}:ip`,
          identity: request.ip || "unknown",
          max: action === "login" ? 40 : 20,
          windowMinutes: 60,
        },
        ...(email
          ? [
              {
                scope: `${action}:email`,
                identity: email,
                max: action === "login" ? 10 : 3,
                windowMinutes: 60,
              },
            ]
          : []),
      ];
      const checks = await Promise.all(rules.map(check));
      const blocked = checks.find((result) => result.blocked);
      if (blocked) {
        response.setHeader("Retry-After", String(blocked.retryAfter));
        response
          .status(429)
          .json({ error: "Too many attempts. Please try again later." });
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

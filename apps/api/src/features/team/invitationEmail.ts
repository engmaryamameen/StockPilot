const theme = {
  canvas: "#f6f8f6",
  ink: "#1c2b29",
  muted: "#62716d",
  brand: "#176d58",
  forest: "#173f36",
  mint: "#bcebd5",
  line: "#dce5e0",
};
const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

export function invitationEmail(shopName: string, inviteUrl: string) {
  const safeShopName = escapeHtml(shopName);
  const safeUrl = escapeHtml(inviteUrl);

  return {
    subject: `Join ${shopName.replace(/[\r\n]+/g, " ")} on StockPilot`,
    text: [
      `You've been invited to join ${shopName} on StockPilot.`,
      "",
      "Accept your invitation:",
      inviteUrl,
      "",
      "This private link expires in 7 days. If you weren't expecting it, you can ignore this email.",
      "",
      "StockPilot — A clearer way to run your shop",
    ].join("\n"),
    // Email clients vary widely in CSS support; use tables and inline styles for the layout.
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Join ${safeShopName} on StockPilot</title>
  <style>@media screen and (max-width:480px){.email-hero,.email-content{padding:30px 24px !important}.email-title{font-size:30px !important}.email-shell{border-radius:14px !important}.email-cta{width:100% !important}.email-action{display:block !important;text-align:center !important}}</style>
</head>
<body style="margin:0;padding:0;background:${theme.canvas};color:${theme.ink};font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${safeShopName} invited you to their StockPilot team.</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${theme.canvas};">
    <tr><td align="center" style="padding:40px 16px 48px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" class="email-shell" style="width:100%;max-width:560px;overflow:hidden;border-radius:18px;background:#ffffff;">
        <tr><td class="email-hero" bgcolor="${theme.forest}" style="padding:32px 40px 34px;background:${theme.forest};background-image:linear-gradient(135deg,#173f36 0%,#176d58 72%,#329774 100%);">
          <p style="margin:0 0 36px;font-size:22px;line-height:1.2;font-weight:800;letter-spacing:-0.7px;color:#ffffff;">Stock<span style="color:${theme.mint};">Pilot</span></p>
          <p style="margin:0 0 12px;font-size:11px;line-height:1.4;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${theme.mint};">Team invitation</p>
          <h1 class="email-title" style="margin:0;font-size:36px;line-height:1.12;font-weight:800;letter-spacing:-1.1px;color:#ffffff;">You&rsquo;re invited.</h1>
          <p style="margin:16px 0 0;font-size:17px;line-height:1.5;color:#e5f5ed;">Join <strong style="color:#ffffff;">${safeShopName}</strong> on StockPilot.</p>
        </td></tr>
        <tr><td class="email-content" style="padding:32px 40px 30px;background:#ffffff;">
          <p style="margin:0 0 12px;font-size:19px;line-height:1.35;font-weight:700;letter-spacing:-0.3px;color:${theme.ink};">Your team is ready for you.</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:${theme.muted};">See products, orders, and stock changes together in your new workspace. Accept the invitation to get started.</p>
          <table class="email-cta" role="presentation" cellpadding="0" cellspacing="0" border="0" width="236" style="width:236px;max-width:100%;"><tr><td bgcolor="${theme.brand}" style="border-radius:9px;background:${theme.brand};"><a class="email-action" href="${safeUrl}" style="display:block;padding:14px 20px;color:#ffffff;font-size:15px;line-height:1.3;font-weight:700;text-align:center;text-decoration:none;">Accept invitation</a></td></tr></table>
          <p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:${theme.muted};">This private invitation expires in 7 days.</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:24px;border-top:1px solid ${theme.line};"><tr><td style="padding-top:18px;font-size:13px;line-height:1.6;color:${theme.muted};">If you weren&rsquo;t expecting this email, you can ignore it. If the button doesn&rsquo;t work, <a href="${safeUrl}" style="color:${theme.brand};text-decoration:underline;">open your invitation</a>.</td></tr></table>
        </td></tr>
      </table>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="width:100%;max-width:560px;"><tr><td style="padding:20px 6px 0;font-size:12px;line-height:1.6;text-align:center;color:${theme.muted};">StockPilot &middot; A clearer way to run your shop</td></tr></table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}

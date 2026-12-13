import assert from "node:assert/strict";
import { test } from "node:test";
import { invitationEmail } from "../features/team/invitationEmail.js";

test("staff invitation includes branded HTML and a usable text alternative", () => {
  const inviteUrl = "https://stockpilot.example/?invite=abc123";
  const message = invitationEmail("Corner Shop", inviteUrl);

  assert.match(message.subject, /Corner Shop/);
  assert.match(message.html, /Stock<span style="color:#bcebd5;">Pilot/);
  assert.match(message.html, /Accept invitation/);
  assert.match(
    message.html,
    /href="https:\/\/stockpilot\.example\/\?invite=abc123"/,
  );
  assert.match(message.html, /expires in 7 days/);
  assert.match(message.text, /Corner Shop/);
  assert.match(message.text, /https:\/\/stockpilot\.example\/\?invite=abc123/);
});

test("staff invitation escapes shop names and links in HTML", () => {
  const message = invitationEmail(
    '<script>alert("x")</script> & Sons',
    'https://stockpilot.example/?invite=abc&return="shop"',
  );

  assert.doesNotMatch(message.html, /<script>/);
  assert.match(
    message.html,
    /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; Sons/,
  );
  assert.match(message.html, /invite=abc&amp;return=&quot;shop&quot;/);
});

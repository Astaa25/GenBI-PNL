import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createSignedOAuthState,
  verifySignedOAuthState,
} from "../src/lib/cms/form-email-auth";
import {
  escapeHtml,
  isSafeProofUrl,
  matchesRasterImageSignature,
  sanitizeInternalRedirectPath,
  sanitizeRichHtml,
  sanitizeSafeUrl,
} from "../src/lib/utils";

describe("Keamanan Redirect, URL & Sanitasi XSS", () => {
  it("menolak open redirect seperti //evil.com, /\\evil.com, dan URL eksternal", () => {
    assert.equal(sanitizeInternalRedirectPath("//evil.com", "/admin"), "/admin");
    assert.equal(sanitizeInternalRedirectPath("/\\evil.com", "/admin"), "/admin");
    assert.equal(sanitizeInternalRedirectPath("https://evil.com/phish", "/form"), "/form");
    assert.equal(sanitizeInternalRedirectPath("/admin\r\nSet-Cookie: a=1", "/admin"), "/admin");
    assert.equal(sanitizeInternalRedirectPath("/admin/attendance?tab=1", "/admin"), "/admin/attendance?tab=1");
  });

  it("memvalidasi proofUrl dan tautan eksternal agar bebas skema berbahaya", () => {
    assert.equal(isSafeProofUrl(""), true);
    assert.equal(isSafeProofUrl("/uploads/attendance-proofs/bukti-123.png"), true);
    assert.equal(
      isSafeProofUrl("https://uwoingzmpxlsebltxdky.supabase.co/storage/v1/object/public/genbi-media/attendance-proofs/a.jpg"),
      true
    );
    assert.equal(isSafeProofUrl("javascript:alert(document.cookie)"), false);
    assert.equal(isSafeProofUrl("data:text/html,<script>alert(1)</script>"), false);
    assert.equal(isSafeProofUrl("/uploads/attendance-proofs/../../etc/passwd"), false);

    assert.equal(sanitizeSafeUrl("javascript:alert(1)"), undefined);
    assert.equal(sanitizeSafeUrl("//evil.com"), undefined);
    assert.equal(sanitizeSafeUrl("https://instagram.com/genbi_pnl"), "https://instagram.com/genbi_pnl");
  });

  it("membersihkan bypass XSS seperti <img/onerror=...>, SVG, dan entitas javascript:", () => {
    const slashHandler = sanitizeRichHtml('<img/onerror=alert(1) src="https://genbipnl.my.id/a.png">');
    assert.doesNotMatch(slashHandler, /onerror/i);

    const svgAttack = sanitizeRichHtml('<svg onload="alert(1)"><script>alert(2)</script></svg><p>Aman</p>');
    assert.doesNotMatch(svgAttack, /<svg|onload|<script/i);
    assert.match(svgAttack, /<p>Aman<\/p>/);

    const unquotedJs = sanitizeRichHtml('<a href=javascript:alert(1)>Klik</a>');
    assert.doesNotMatch(unquotedJs, /javascript:/i);

    const entityJs = sanitizeRichHtml('<a href="&#106;avascript:alert(1)">Klik</a>');
    assert.doesNotMatch(entityJs, /javascript:|&#106;/i);
  });

  it("memverifikasi tanda tangan magic bytes berkas gambar dan menolak berkas palsu", () => {
    const fakePng = Buffer.from("<html><script>alert(1)</script></html>", "utf8");
    assert.equal(matchesRasterImageSignature(fakePng, "image/png"), false);

    const realPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    assert.equal(matchesRasterImageSignature(realPng, "image/png"), true);

    const realJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    assert.equal(matchesRasterImageSignature(realJpg, "image/jpeg"), true);
  });

  it("melindungi state OAuth Google dengan tanda tangan HMAC dan nonce CSRF", () => {
    const state = createSignedOAuthState("/form/GENBI26U1", "nonce-abc-123");
    const valid = verifySignedOAuthState(state, "nonce-abc-123");
    assert.deepEqual(valid, { next: "/form/GENBI26U1" });

    assert.equal(verifySignedOAuthState(state, "nonce-salah"), null);
    assert.equal(verifySignedOAuthState(`${state}x`, "nonce-abc-123"), null);

    const forged = Buffer.from(JSON.stringify({ next: "//evil.com", nonce: "nonce-abc-123", exp: Date.now() + 60000 })).toString("base64url") + ".invalidsig";
    assert.equal(verifySignedOAuthState(forged, "nonce-abc-123"), null);
  });

  it("melakukan escape karakter HTML untuk salinan email formulir", () => {
    assert.equal(
      escapeHtml('<script>alert("xss")</script> & \'test\''),
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;"
    );
  });
});


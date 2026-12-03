import assert from "node:assert/strict";
import test from "node:test";

// Set before importing anything that reads it. auth.ts resolves the secret
// lazily inside each call, so a static import below is safe.
process.env.SESSION_SECRET ??= "test-secret-0123456789abcdef0123456789";

import { createSessionToken, safeEqual, verifySessionToken } from "./auth";

const encoder = new TextEncoder();

/** Rebuild a token with an arbitrary expiry, signed with the real secret. */
async function tokenExpiringAt(expiresAt: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(process.env.SESSION_SECRET as string),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const payload = String(expiresAt);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const b64 = Buffer.from(new Uint8Array(sig))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${payload}.${b64}`;
}

test("a freshly issued session token verifies", async () => {
  assert.equal(await verifySessionToken(await createSessionToken()), true);
});

test("rejects missing, malformed and empty tokens", async () => {
  assert.equal(await verifySessionToken(undefined), false);
  assert.equal(await verifySessionToken(null), false);
  assert.equal(await verifySessionToken(""), false);
  assert.equal(await verifySessionToken("garbage"), false);
  assert.equal(await verifySessionToken(".abc"), false);
});

test("rejects a token whose signature was tampered with", async () => {
  const token = await createSessionToken();
  const [payload, signature] = token.split(".");

  // Flip one character of the signature.
  const flipped = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
  assert.equal(await verifySessionToken(`${payload}.${flipped}`), false);
});

test("rejects an extended expiry that was not re-signed", async () => {
  const token = await createSessionToken();
  const signature = token.split(".")[1];
  const farFuture = String(Date.now() + 1000 * 60 * 60 * 24 * 3650);

  // The classic forgery: keep a valid signature, swap the payload.
  assert.equal(await verifySessionToken(`${farFuture}.${signature}`), false);
});

test("rejects a correctly signed but expired token", async () => {
  const expired = await tokenExpiringAt(Date.now() - 1000);
  assert.equal(await verifySessionToken(expired), false);

  const valid = await tokenExpiringAt(Date.now() + 60_000);
  assert.equal(await verifySessionToken(valid), true, "same construction, unexpired");
});

test("safeEqual matches only identical strings", () => {
  assert.equal(safeEqual("hunter2", "hunter2"), true);
  assert.equal(safeEqual("hunter2", "hunter3"), false);
  assert.equal(safeEqual("hunter2", "hunter2x"), false, "prefix is not a match");
  assert.equal(safeEqual("", ""), true);
  assert.equal(safeEqual("héllo", "héllo"), true, "multi-byte characters");
});

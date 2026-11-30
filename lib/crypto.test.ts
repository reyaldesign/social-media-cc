// Run: ENCRYPTION_KEY=$(openssl rand -hex 32) node --experimental-strip-types lib/crypto.test.ts
import assert from "node:assert/strict";
import { decrypt, encrypt } from "./crypto.ts";

const blob = encrypt("secret-token");
assert.equal(decrypt(blob), "secret-token");
assert.notEqual(encrypt("secret-token"), blob); // fresh IV each time
assert.throws(() => decrypt(blob.slice(0, -4) + "AAAA")); // tampering is detected
console.log("crypto ok");

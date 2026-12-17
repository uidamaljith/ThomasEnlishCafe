// Encrypts _src/content.json → data/content.enc.json (AES-256-GCM, key from PBKDF2-SHA256).
// Run: npm run build:data   (optional: set TEC_KEY to use your own passphrase; keep js/app.js in sync)
//
// Honest note: the browser has to decrypt this, so the passphrase ships inside js/app.js.
// This stops casual copying and scraping of the raw JSON. It is NOT protection against a
// determined person. Never put secrets (API keys, private data) in this content.
import { readFile, writeFile } from "node:fs/promises";
import { webcrypto as crypto } from "node:crypto";

const PASS = process.env.TEC_KEY || "tec·café·2027·words-that-sound-native";
const ITER = 150000;
const b64 = (u8) => Buffer.from(u8).toString("base64");

const src = await readFile(new URL("../_src/content.json", import.meta.url), "utf8");
JSON.parse(src); // validate before encrypting

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(PASS), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(src)));

const out = { v: 1, alg: "AES-256-GCM", kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data) };
await writeFile(new URL("../data/content.enc.json", import.meta.url), JSON.stringify(out));
console.log(`content encrypted: ${src.length} chars → data/content.enc.json (${JSON.stringify(out).length} bytes)`);

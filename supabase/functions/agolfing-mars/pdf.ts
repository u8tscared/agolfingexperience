// PDF de devis / pro forma à la charte AGE, rangés dans un stockage privé Supabase (lien signé, 14 jours),
// et envoi automatique avec pièce jointe (service Resend, activé quand RESEND_API_KEY et MAIL_FROM sont posés).
import * as PDFLib from "npm:pdf-lib@1.17.1";
import fontkit from "npm:@pdf-lib/fontkit@1.1.1";
import { buildPdf } from "./pdf-core.js";

const BUCKET = "mars-pdf";
const env = (k: string) => Deno.env.get(k) ?? "";
const sb = (path: string, init: RequestInit = {}) => fetch(`${env("SUPABASE_URL")}/storage/v1${path}`, { ...init, headers: { Authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`, apikey: env("SUPABASE_SERVICE_ROLE_KEY"), ...(init.headers ?? {}) } });
let bucketReady = false;

export const docPdf = (d: any, kind: "devis" | "proforma") => buildPdf({ PDFLib, fontkit, fetchFn: fetch }, d, kind) as Promise<Uint8Array>;

export async function storePdf(bytes: Uint8Array, name: string) {
  if (!bucketReady) {
    await sb("/bucket", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) }).catch(() => {});
    bucketReady = true;
  }
  const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID().slice(0, 8)}-${name}`;
  const up = await sb(`/object/${BUCKET}/${path}`, { method: "POST", headers: { "Content-Type": "application/pdf", "x-upsert": "true" }, body: bytes });
  if (!up.ok) throw new Error(`Stockage du PDF impossible (${up.status}) : ${(await up.text()).slice(0, 200)}`);
  const sg = await sb(`/object/sign/${BUCKET}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 14 * 24 * 3600 }) });
  const j = await sg.json().catch(() => ({}));
  if (!sg.ok || !j.signedURL) throw new Error(`Lien du PDF impossible (${sg.status}).`);
  return `${env("SUPABASE_URL")}/storage/v1${j.signedURL}&download=${encodeURIComponent(name)}`;
}

export const mailReady = () => !!(env("RESEND_API_KEY") && env("MAIL_FROM"));
export const mailFrom = () => env("MAIL_FROM");

export async function sendMail(m: { to: string[]; cc?: string[]; subject: string; html: string; attachments: { filename: string; bytes: Uint8Array }[] }) {
  const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM"), to: m.to, cc: m.cc?.length ? m.cc : undefined, reply_to: env("MAIL_REPLY_TO") || undefined, subject: m.subject, html: m.html, attachments: m.attachments.map((a) => ({ filename: a.filename, content: b64(a.bytes) })) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`L'envoi a échoué (${r.status}) : ${j.message ?? JSON.stringify(j).slice(0, 200)}`);
  return j.id as string;
}

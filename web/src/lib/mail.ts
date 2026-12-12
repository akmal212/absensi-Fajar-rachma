import "server-only";
import { gmail as gmailApi } from "@googleapis/gmail";
import { env, schoolAccount, useOAuth } from "./google";

const b64url = (s: string) => Buffer.from(s).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const encodeHeader = (s: string) => `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`;

/** Kirim email dari akun Google sekolah via Gmail API. Return true jika terkirim. */
export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (!to) return false;
  if (!useOAuth()) {
    console.info(`[mail:dev] ke ${to} | ${subject}\n${text}`);
    return false;
  }
  const boundary = "b_" + Math.random().toString(36).slice(2);
  const raw = [
    `To: ${to}`,
    `From: ${encodeHeader(env.mailFrom)} <me>`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "",
    text,
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "",
    html ?? text.replace(/\n/g, "<br>"),
    `--${boundary}--`,
  ].join("\r\n");
  try {
    await gmailApi({ version: "v1", auth: schoolAccount() }).users.messages.send({
      userId: "me",
      requestBody: { raw: b64url(raw) },
    });
    return true;
  } catch (e) {
    console.error("Gagal kirim email", e);
    return false;
  }
}

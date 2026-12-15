import "server-only";
import { gmail as gmailApi } from "@googleapis/gmail";
import { env, schoolAccount, hasOAuth } from "./google";

const b64url = (s: string) => Buffer.from(s).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const encodeHeader = (s: string) => `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`;

export type Attachment = { filename: string; mime: string; content: string | Buffer };

const wrap76 = (b64: string) => b64.replace(/(.{76})/g, "$1\r\n");

/** Kirim email dari akun Google sekolah via Gmail API. Return true jika terkirim. */
export async function sendMail(to: string, subject: string, text: string, html?: string, attachments: Attachment[] = []) {
  if (!to) return false;
  if (!hasOAuth()) {
    console.info(`[mail:dev] ke ${to} | ${subject}\n${text}${attachments.length ? `\n[lampiran: ${attachments.map((a) => a.filename).join(", ")}]` : ""}`);
    return false;
  }
  const boundary = "b_" + Math.random().toString(36).slice(2);
  const alt = [
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "",
    text,
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "",
    html ?? text.replace(/\n/g, "<br>"),
    `--${boundary}--`,
  ];
  let head: string[];
  let body: string[];
  if (attachments.length) {
    const outer = "m_" + Math.random().toString(36).slice(2);
    head = [`Content-Type: multipart/mixed; boundary="${outer}"`];
    body = [
      `--${outer}`,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      "",
      ...alt,
      ...attachments.flatMap((a) => [
        `--${outer}`,
        `Content-Type: ${a.mime}; name="${a.filename}"`,
        "Content-Transfer-Encoding: base64",
        `Content-Disposition: attachment; filename="${a.filename}"`,
        "",
        wrap76(Buffer.from(a.content).toString("base64")),
      ]),
      `--${outer}--`,
    ];
  } else {
    head = [`Content-Type: multipart/alternative; boundary="${boundary}"`];
    body = alt;
  }
  const from = env.mailFromAddress ? [`From: ${encodeHeader(env.mailFrom)} <${env.mailFromAddress}>`] : [];
  const raw = [...from, `To: ${to}`, `Subject: ${encodeHeader(subject)}`, "Auto-Submitted: auto-generated", "MIME-Version: 1.0", ...head, "", ...body].join("\r\n");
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

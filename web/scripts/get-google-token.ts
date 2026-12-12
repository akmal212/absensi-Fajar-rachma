/**
 * Mengambil GOOGLE_REFRESH_TOKEN untuk akun Google sekolah (Drive + Gmail), cukup sekali.
 *   npm run google:token
 * Syarat: GOOGLE_OAUTH_CLIENT_ID/SECRET terisi (OAuth client tipe "Web application"
 * dengan redirect URI http://localhost:53682/callback).
 */
import { config } from "dotenv";
import http from "node:http";
import { OAuth2Client } from "google-auth-library";

config({ path: ".env.local" });
const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const secret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
if (!clientId || !secret) {
  console.error("Isi GOOGLE_OAUTH_CLIENT_ID dan GOOGLE_OAUTH_CLIENT_SECRET di .env.local dulu.");
  process.exit(1);
}
const redirect = "http://localhost:53682/callback";
const client = new OAuth2Client(clientId, secret, redirect);
const url = client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent", // memastikan refresh token selalu diberikan
  scope: ["https://www.googleapis.com/auth/drive.file", "https://www.googleapis.com/auth/gmail.send"],
});
console.log("\nBuka link ini di browser, login dengan AKUN GOOGLE SEKOLAH, lalu izinkan:\n\n" + url + "\n");

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url!, redirect);
  if (u.pathname !== "/callback") return void res.end();
  const code = u.searchParams.get("code");
  if (!code) return void res.end("Tidak ada kode. Coba ulangi.");
  try {
    const { tokens } = await client.getToken(code);
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end("<h3>Berhasil. Kembali ke terminal.</h3>");
    if (!tokens.refresh_token) console.error("Refresh token tidak diberikan. Cabut akses aplikasi di https://myaccount.google.com/permissions lalu ulangi.");
    else console.log("Salin baris ini ke .env.local (dan ke Environment Variables Vercel):\n\nGOOGLE_REFRESH_TOKEN=" + tokens.refresh_token + "\n");
  } catch (e) {
    res.end("Gagal: " + (e as Error).message);
    console.error(e);
  }
  server.close();
});
server.listen(53682);

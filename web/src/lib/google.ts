import "server-only";
import { JWT, OAuth2Client } from "google-auth-library";

export const env = {
  spreadsheetId: process.env.SPREADSHEET_ID ?? "",
  saEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "",
  saKey: (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
  oauthId: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
  oauthSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
  refreshToken: process.env.GOOGLE_REFRESH_TOKEN ?? "",
  driveRoot: process.env.DRIVE_ROOT_FOLDER_ID ?? "",
  mailFrom: process.env.MAIL_FROM_NAME ?? "Absensi Fajar Rachma",
  mailFromAddress: process.env.MAIL_FROM_ADDRESS ?? "",
  appUrl: process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000",
};

/** Sheets tersedia jika service account + spreadsheet sudah diisi. */
export const hasSheets = () => Boolean(env.spreadsheetId && env.saEmail && env.saKey);
/** Drive & Gmail tersedia jika refresh token akun sekolah sudah diisi. */
export const hasOAuth = () => Boolean(env.oauthId && env.oauthSecret && env.refreshToken);

let jwt: JWT | null = null;
export function serviceAccount() {
  jwt ??= new JWT({
    email: env.saEmail,
    key: env.saKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return jwt;
}

let oauth: OAuth2Client | null = null;
export function schoolAccount() {
  if (!oauth) {
    oauth = new OAuth2Client(env.oauthId, env.oauthSecret);
    oauth.setCredentials({ refresh_token: env.refreshToken });
  }
  return oauth;
}

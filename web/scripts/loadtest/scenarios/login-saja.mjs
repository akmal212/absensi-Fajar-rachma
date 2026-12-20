// Hanya login (csrf + callback credentials). Mengukur biaya bcrypt/Auth.js dan lonjakan login serentak.
export default {
  id: "login-saja",
  label: "Login saja",
  description: "csrf lalu login. Memicu sync Neon-ke-Sheets maksimal 1x per 15 menit.",
  risk: "read",
  params: [],
  async run() {},
};

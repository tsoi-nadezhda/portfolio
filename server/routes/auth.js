const crypto = require("crypto");
const config = require("../config");
const db = require("../db");
const { sendConfirmation } = require("../mail");
const rateLimit = require("../rateLimit");
const { loadUser, requireAuth, readSessionId } = require("../middleware/auth");
const { ok, fail, wrap, text, createRouter } = require("../http");

const router = createRouter();

// Ограничения частоты для эндпоинтов авторизации.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const emailKey = (req) => text(req.body && req.body.email, 255).toLowerCase();
const confirmEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  key: emailKey,
});
const resendIpLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const resendEmailLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1,
  key: emailKey,
  message: "Wait a minute before requesting another email",
});

// Создаёт код и токен подтверждения и отправляет письмо.
// Если письмо не ушло, аккаунт и код остаются, письмо можно запросить повторно через /auth/resend.
function confirmationLink(token) {
  const url = new URL(config.FRONTEND_URL);
  url.hash = `/confirm/${encodeURIComponent(token)}`;
  return url.href;
}
async function issueConfirmation(account) {
  const code = String(crypto.randomInt(100000, 1000000));
  const token = crypto.randomBytes(32).toString("hex");
  await db.saveConfirmation(account.id, code, token);
  return sendConfirmation({
    to: account.email,
    name: account.name,
    code,
    link: confirmationLink(token),
  });
}

const sessionCookie = {
  httpOnly: true,
  sameSite: "none",
  secure: true,
  path: "/",
};

// Создаёт сессию в БД и выставляет cookie с тем же сроком жизни.
// Возвращает id сессии: клиент сохраняет его сам, если браузер отклонил cookie.
async function beginSession(req, res, userId, rememberMe) {
  const sessionId = crypto.randomUUID();
  const ttlMs = rememberMe
    ? config.SESSION_REMEMBER_DAYS * 24 * 60 * 60 * 1000
    : config.SESSION_TTL_HOURS * 60 * 60 * 1000;
  await db.createSession(sessionId, userId, ttlMs, {
    userAgent: text(req.get("user-agent") || "", 300),
    ip: text(req.ip || "", 64),
  });
  res.cookie("sessionId", sessionId, { ...sessionCookie, maxAge: ttlMs });
  return sessionId;
}

function describeSession(row) {
  const agent = (row.user_agent || "").toLowerCase();
  let browser = "Browser";
  if (agent.includes("edg/")) browser = "Edge";
  else if (agent.includes("chrome/") || agent.includes("crios/")) browser = "Chrome";
  else if (agent.includes("firefox/") || agent.includes("fxios/")) browser = "Firefox";
  else if (agent.includes("safari/")) browser = "Safari";
  else if (!agent) browser = "";
  let os = "";
  if (agent.includes("windows")) os = "Windows";
  else if (agent.includes("android")) os = "Android";
  else if (agent.includes("iphone") || agent.includes("ipad")) os = "iPhone";
  else if (agent.includes("mac os")) os = "Mac";
  else if (agent.includes("linux")) os = "Linux";
  const ip = row.ip || "";
  const here = ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
  return {
    id: row.public_id,
    browser,
    os,
    place: here ? "This computer" : ip,
    createdAt: row.created_at,
  };
}

router.get(
  "/me",
  loadUser,
  requireAuth,
  wrap(async (req, res) => {
    const me = req.user;
    res.json(
      ok({ id: me.id, email: me.email, login: me.login, name: me.name }),
    );
  }),
);

router.post(
  "/register",
  authLimiter,
  wrap(async (req, res) => {
    const name = text(req.body && req.body.name, 101);
    const email = emailKey(req);
    const password =
      req.body && typeof req.body.password === "string"
        ? req.body.password
        : "";
    if (!name) return res.json(fail("Name is required"));
    if (name.length > 100) return res.json(fail("Name is too long"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.json(fail("Email is required"));
    if (password.length > 200) return res.json(fail("Password is too long"));
    if (password.length < 4)
      return res.json(fail("Password must be at least 4 characters"));
    const account = await db.createAccount(name, email, password);
    if (account.error) return res.json(fail(account.error));
    const sent = await issueConfirmation(account);
    res.json(ok({ pending: true, email: account.email, mailed: sent.sent }));
  }),
);

// Повторная отправка письма. Ответ всегда одинаковый, чтобы не раскрывать, зарегистрирован ли email.
router.post(
  "/resend",
  resendIpLimiter,
  resendEmailLimiter,
  wrap(async (req, res) => {
    const account = await db.findUnverifiedAccount(emailKey(req));
    if (account) await issueConfirmation(account);
    res.json(ok({ pending: true }));
  }),
);

router.post(
  "/confirm",
  authLimiter,
  confirmEmailLimiter,
  wrap(async (req, res) => {
    const code = text(req.body && req.body.code, 12);
    const account = await db.confirmByCode(emailKey(req), code);
    if (!account) return res.json(fail("The code is wrong or expired"));
    const token = await beginSession(req, res, account.id, true);
    res.json(ok({ userId: account.id, token }));
  }),
);

router.post(
  "/confirm/:token",
  authLimiter,
  wrap(async (req, res) => {
    const account = await db.confirmByToken(req.params.token);
    if (!account)
      return res.json(fail("This confirmation link is invalid or expired"));
    const token = await beginSession(req, res, account.id, true);
    res.json(ok({ userId: account.id, token }));
  }),
);

router.post(
  "/login",
  authLimiter,
  wrap(async (req, res) => {
    const email = emailKey(req);
    const password =
      req.body && typeof req.body.password === "string"
        ? req.body.password
        : "";
    const rememberMe = Boolean(req.body && req.body.rememberMe);
    const account = await db.findAccount(email, password);
    if (!account) return res.json(fail("Incorrect email or password"));
    if (!account.emailVerified)
      return res.json(fail("Confirm your email before signing in"));
    const token = await beginSession(req, res, account.id, rememberMe);
    res.json(ok({ userId: account.id, token }));
  }),
);

router.get(
  "/sessions",
  loadUser,
  requireAuth,
  wrap(async (req, res) => {
    const currentId = readSessionId(req);
    await db.rememberSession(currentId, {
      userAgent: text(req.get("user-agent") || "", 300),
      ip: text(req.ip || "", 64),
    });
    const rows = await db.listSessions(req.user.id);
    res.json(ok({
      sessions: rows.map((row) => ({ ...describeSession(row), current: row.id === currentId })),
    }));
  }),
);

router.delete(
  "/sessions/:publicId",
  loadUser,
  requireAuth,
  wrap(async (req, res) => {
    if (!/^[0-9a-f-]{32,36}$/i.test(req.params.publicId)) return res.json(fail("Session not found"));
    const removed = await db.deleteSessionByPublicId(req.user.id, req.params.publicId);
    if (!removed) return res.json(fail("Session not found"));
    const current = removed.id === readSessionId(req);
    if (current) res.clearCookie("sessionId", sessionCookie);
    res.json(ok({ current }));
  }),
);

router.put(
  "/password",
  authLimiter,
  loadUser,
  requireAuth,
  wrap(async (req, res) => {
    const currentPassword = req.body && typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = req.body && typeof req.body.newPassword === "string" ? req.body.newPassword : "";
    if (newPassword.length < 4) return res.json(fail("Password must be at least 4 characters"));
    if (newPassword.length > 200) return res.json(fail("Password is too long"));
    if (newPassword === currentPassword) return res.json(fail("Choose a different password"));
    const result = await db.changePassword(req.user.id, currentPassword, newPassword);
    if (result.error) return res.json(fail(result.error));
    res.json(ok());
  }),
);

router.delete(
  "/account",
  authLimiter,
  loadUser,
  requireAuth,
  wrap(async (req, res) => {
    const password = req.body && typeof req.body.password === "string" ? req.body.password : "";
    const result = await db.deleteAccount(req.user.id, password);
    if (result.error) return res.json(fail(result.error));
    res.clearCookie("sessionId", sessionCookie);
    res.json(ok());
  }),
);

router.delete(
  "/login",
  wrap(async (req, res) => {
    await db.deleteSession(readSessionId(req));
    res.clearCookie("sessionId", sessionCookie);
    res.json(ok());
  }),
);

module.exports = router;

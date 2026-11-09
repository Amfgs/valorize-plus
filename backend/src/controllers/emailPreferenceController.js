const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../config/security");
const repository = require("../services/repository");
const asyncHandler = require("../utils/asyncHandler");

function decodeUnsubscribeToken(token) {
  try {
    const payload = jwt.verify(String(token || ""), getJwtSecret(), {
      algorithms: ["HS256"],
      audience: "betterway-email",
      issuer: "betterway"
    });
    return payload.purpose === "email_unsubscribe" && payload.sub ? payload : null;
  } catch {
    return null;
  }
}

function page({ title, message, token = "", confirm = false, status = "neutral" }) {
  const safeToken = encodeURIComponent(token);
  const color = status === "success" ? "#0d6b4f" : status === "error" ? "#a72929" : "#10221c";
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <title>${title} | BW</title>
    <style>
      * { box-sizing: border-box; }
      body { align-items: center; background: #f3f7f5; color: #10221c; display: flex; font-family: Arial, sans-serif; justify-content: center; margin: 0; min-height: 100vh; padding: 24px; }
      main { background: #fff; border: 1px solid #dce6e1; border-radius: 14px; box-shadow: 0 18px 50px rgba(16,34,28,.09); max-width: 520px; padding: 36px; text-align: center; width: 100%; }
      .brand { color: #0d6b4f; font-size: 18px; font-weight: 800; margin: 0 0 30px; }
      h1 { color: ${color}; font-size: 28px; line-height: 1.15; margin: 0 0 14px; }
      p { color: #52635b; font-size: 15px; line-height: 1.6; margin: 0 auto 24px; }
      button { background: #0d6b4f; border: 0; border-radius: 9px; color: #fff; cursor: pointer; font-size: 15px; font-weight: 700; min-height: 46px; padding: 0 20px; width: 100%; }
      small { color: #6e7d76; display: block; line-height: 1.5; margin-top: 18px; }
    </style>
  </head>
  <body>
    <main>
      <div class="brand">BW · Better Way</div>
      <h1>${title}</h1>
      <p>${message}</p>
      ${confirm ? `<form method="post" action="/api/email-preferences/unsubscribe?token=${safeToken}"><button type="submit">Parar de receber e-mails</button></form><small>Mensagens essenciais de segurança, como recuperação de senha, continuarão disponíveis.</small>` : ""}
    </main>
  </body>
</html>`;
}

async function userFromToken(token) {
  const payload = decodeUnsubscribeToken(token);
  if (!payload) return null;
  return repository.findUserById(payload.sub);
}

const showUnsubscribe = asyncHandler(async (req, res) => {
  const token = String(req.query.token || "");
  const user = await userFromToken(token);
  if (!user) {
    return res.status(400).type("html").send(page({
      title: "Link inválido",
      message: "Este link de cancelamento não é válido. Abra a BW para revisar suas preferências de comunicação.",
      status: "error"
    }));
  }

  if (user.notificationPreferences?.emailEnabled === false) {
    return res.type("html").send(page({
      title: "Inscrição já cancelada",
      message: "Os alertas, lembretes e relatórios por e-mail já estão desativados para esta conta.",
      status: "success"
    }));
  }

  return res.type("html").send(page({
    title: "Cancelar e-mails da BW?",
    message: "Você deixará de receber alertas, lembretes diários e relatórios. Esta alteração pode ser desfeita nas configurações do seu perfil.",
    token,
    confirm: true
  }));
});

const unsubscribe = asyncHandler(async (req, res) => {
  const token = String(req.query.token || req.body?.token || "");
  const user = await userFromToken(token);
  if (!user) {
    return res.status(400).type("html").send(page({
      title: "Link inválido",
      message: "Não foi possível cancelar a inscrição com este link.",
      status: "error"
    }));
  }

  await repository.updateUser(user.id, {
    notificationPreferences: {
      ...(user.notificationPreferences || {}),
      emailEnabled: false,
      dailyEntryReminder: false
    }
  });

  return res.type("html").send(page({
    title: "E-mails cancelados",
    message: "Você não receberá mais alertas, lembretes ou relatórios da BW. As mensagens essenciais de segurança da conta continuam funcionando.",
    status: "success"
  }));
});

module.exports = { showUnsubscribe, unsubscribe };

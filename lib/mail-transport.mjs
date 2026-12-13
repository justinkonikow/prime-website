import nodemailer from 'nodemailer';

// Both inquiry notifications and account verification use the same SMTP
// connection rules. Existing PRIME settings specify port465 without a separate
// SMTP_SECURE flag: an explicit false would prevent the implicit TLS handshake.
export function createMailTransport(env = process.env) {
  const port = Number(env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid SMTP port');
  const secure = port === 465 || env.SMTP_SECURE === 'true';
  return nodemailer.createTransport({
    host: env.SMTP_HOST, port, secure, requireTLS: !secure,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true,
  });
}

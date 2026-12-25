import nodemailer from 'nodemailer';

export type Delivery = (to: string, message: { subject: string; text: string }) => Promise<void>;

export function resetMessage(code: string) {
  return {
    subject: 'Reset your OpenCivic password',
    text: 'Your six-digit OpenCivic code is ' + code +
      '. Enter it within 15 minutes on the reset page. Do not share it.\n\n' +
      'If you did not request a password reset, ignore this email.',
  };
}

export const changedMessage = {
  subject: 'Your OpenCivic password was changed',
  text: 'Your OpenCivic password was successfully changed. You have been signed out on all devices.\n\n' +
    'If you made this change, no further action is needed.\n\n' +
    'If this was not you, reset your password immediately. Open your organization’s OpenCivic sign-in page ' +
    'and select “Forgot password?”. If you cannot regain access, contact your server operator.',
};

export function smtp(): Delivery | undefined {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST) return;
  if (!SMTP_FROM || Boolean(SMTP_USER) !== Boolean(SMTP_PASSWORD)) {
    throw new Error('Set SMTP_FROM and supply both or neither SMTP_USER and SMTP_PASSWORD.');
  }
  const port = Number(SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: true,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  });
  return async (to, message) => {
    await transport.sendMail({ to, from: SMTP_FROM, ...message });
  };
}

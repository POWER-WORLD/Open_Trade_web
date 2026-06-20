import { rawEnv } from './env.js';

export const emailConfig = {
  smtp: {
    host: rawEnv.SMTP_HOST || 'smtp.gmail.com',
    port: rawEnv.SMTP_PORT || 587,
    secure: rawEnv.SMTP_PORT === 465,
    auth: {
      user: rawEnv.SMTP_USER || '',
      pass: rawEnv.SMTP_PASSWORD || '',
    },
    from: rawEnv.EMAIL_FROM || (rawEnv.SMTP_USER ? `"Open Trade Support" <${rawEnv.SMTP_USER}>` : '"Open Trade Support" <noreply@openedtrade.com>'),
  },
};

export type EmailConfig = typeof emailConfig;

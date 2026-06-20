import { env } from './env';

export const emailConfig = {
  smtp: {
    host: env.smtpHost || 'smtp.gmail.com',
    port: env.smtpPort || 587,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser || '',
      pass: env.smtpPass || '',
    },
    from: env.smtpFrom || (env.smtpUser ? `"Open Trade Support" <${env.smtpUser}>` : '"Open Trade Support" <noreply@openedtrade.com>'),
  },
};

export type EmailConfig = typeof emailConfig;

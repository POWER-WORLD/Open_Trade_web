import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

let transporter: nodemailer.Transporter | null = null;

async function getTransporter(): Promise<nodemailer.Transporter> {
  if (transporter) return transporter;

  const smtpHost = env.smtpHost;
  const smtpPort = env.smtpPort;
  const smtpUser = env.smtpUser;
  const smtpPass = env.smtpPass;

  if (smtpHost && smtpPort && smtpUser && smtpPass) {
    logger.info('Using configured SMTP settings for Email Service');
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      // Force IPv4 only to prevent ENETUNREACH IPv6 errors on Render
      family: 4,
    } as any);
  } else {
    logger.info('No custom SMTP configured. Initializing Ethereal Mail Transporter...');
    try {
      const testAccount = await nodemailer.createTestAccount();
      logger.info(`Created Ethereal test account user: ${testAccount.user}`);
      transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
        family: 4,
      } as any);
    } catch (err) {
      logger.error(err, 'Failed to create Ethereal test account, fallback to json transport');
      transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  return transporter;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html?: string;
  text: string;
}): Promise<any> {
  try {
    const client = await getTransporter();
    const fromAddress = env.smtpFrom || '"openatrade Support" <support@openatrade.com>';
    const info = await client.sendMail({
      from: fromAddress,
      to,
      subject,
      text,
      html,
    });

    logger.info(`Email sent successfully to ${to}: ${info.messageId}`);

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      logger.info(`-----------------------------------------`);
      logger.info(`✉️  Ethereal Mail Preview URL: ${previewUrl}`);
      logger.info(`-----------------------------------------`);
    }
    return info;
  } catch (error) {
    logger.error(error, `Error sending email to ${to}`);
    throw error;
  }
}

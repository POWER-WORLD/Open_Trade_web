import nodemailer from 'nodemailer';
import dns from 'node:dns';
import { env } from '../config/env';
import { logger } from '../config/logger';

// Enforce result order during module load or startup to prevent IPv6 connection errors on Render
dns.setDefaultResultOrder('ipv4first');

export interface EmailProvider {
  send(options: { to: string; subject: string; html?: string; text: string }): Promise<any>;
  verify(): Promise<boolean>;
}

export class NodemailerProvider implements EmailProvider {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const host = env.smtpHost;
    const port = env.smtpPort;
    const user = env.smtpUser;
    const pass = env.smtpPass;

    if (host && port && user && pass) {
      logger.info('Using configured SMTP settings for Email Service');
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user,
          pass,
        },
        family: 4, // Force IPv4 only to prevent ENETUNREACH IPv6 errors on Render
        connectionTimeout: 10000, // 10s connection timeout
      } as any);
    } else {
      logger.warn('SMTP configuration is missing. Initializing fallback Ethereal Mail Transporter...');
      this.initializeFallback();
    }
  }

  private async initializeFallback() {
    try {
      const testAccount = await nodemailer.createTestAccount();
      logger.info(`Created Ethereal test account user: ${testAccount.user}`);
      this.transporter = nodemailer.createTransport({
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
      logger.error(err, 'Failed to create Ethereal test account, fallback to JSON transport');
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  public async verify(): Promise<boolean> {
    if (!this.transporter) return false;
    try {
      await this.transporter.verify();
      logger.info('SMTP connection status check: SUCCESS');
      return true;
    } catch (err) {
      logger.error(err, 'SMTP connection status check: FAILED');
      return false;
    }
  }

  public async send(options: { to: string; subject: string; html?: string; text: string }): Promise<any> {
    if (!this.transporter) {
      throw new Error('Transporter not initialized');
    }
    const fromAddress = env.smtpFrom || '"OpenTrade Support" <support@openedtrade.com>';
    return this.transporter.sendMail({
      from: fromAddress,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  }
}

export class EmailService {
  private static instance: EmailService;
  private provider: EmailProvider;

  private constructor() {
    // Default provider is NodemailerProvider, but can easily swap out
    this.provider = new NodemailerProvider();
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  public async verifyConnection(): Promise<boolean> {
    return this.provider.verify();
  }

  public async sendEmail({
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
    const maxRetries = 3;
    let attempt = 0;
    let delay = 1000; // start with 1 second delay

    while (attempt < maxRetries) {
      try {
        attempt++;
        const info = await this.provider.send({
          to,
          subject,
          text,
          ...(html !== undefined ? { html } : {}),
        });
        
        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
          logger.info(`Ethereal Mail Preview URL: ${previewUrl}`);
        }
        return info;
      } catch (error) {
        logger.error(error, `Failed to send email to ${to} (Attempt ${attempt}/${maxRetries})`);
        if (attempt >= maxRetries) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2; // exponential backoff
      }
    }
  }
}

export const emailService = EmailService.getInstance();

// Backward compatibility function export
export async function sendEmail(options: {
  to: string;
  subject: string;
  html?: string;
  text: string;
}): Promise<any> {
  return emailService.sendEmail(options);
}

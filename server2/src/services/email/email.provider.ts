import nodemailer from 'nodemailer';
import dns from 'node:dns';
import { emailConfig } from '../../config/email.config';
import { logger } from '../../config/logger';
import { EmailProvider, SendEmailOptions } from './email.types';

// Force IPv4 result order to prevent ENETUNREACH/IPv6 errors on Render
// try {
//   dns.setDefaultResultOrder('ipv4first');
// } catch (dnsErr) {
//   logger.warn({ err: dnsErr }, 'Could not set default result order to ipv4first');
// }

export class NodemailerProvider implements EmailProvider {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const config = emailConfig.smtp;

    if (config.host && config.port && config.auth.user && config.auth.pass) {
      logger.info(`Initializing Nodemailer SMTP Transporter with host: ${config.host}:${config.port}`);
      
      this.transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.auth.user,
          pass: config.auth.pass,
        },
        family: 4,               // Enforce IPv4 only to prevent Render ENETUNREACH errors
        connectionTimeout: 10000, // 10s connection timeout
        greetingTimeout: 10000,   // 10s greeting timeout
        socketTimeout: 10000,     // 10s socket inactivity timeout
      } as unknown as nodemailer.TransportOptions);
    } else {
      logger.warn('Nodemailer SMTP configuration is missing or incomplete.');
    }
  }

  public async verifyConnection(): Promise<boolean> {
    if (!this.transporter) {
      logger.warn('Nodemailer SMTP verification: Transporter not initialized.');
      return false;
    }
    
    try {
      await this.transporter.verify();
      logger.info('Nodemailer SMTP connection status check: SUCCESS');
      return true;
    } catch (err) {
      // expected SMTP failures use logger.warn instead of logger.error.
      // Do not log raw error stack trace to avoid clutter and leak of secrets.
      const errorMsg = err instanceof Error ? err.message : String(err);
      logger.warn(`Nodemailer SMTP connection status check: FAILED. Reason: ${errorMsg}`);
      return false;
    }
  }

  public async sendEmail(options: SendEmailOptions): Promise<unknown> {
    if (!this.transporter) {
      throw new Error('Email provider transporter is not initialized.');
    }

    const fromAddress = emailConfig.smtp.from;
    return this.transporter.sendMail({
      from: fromAddress,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  }
}

// Registry factory function supporting future provider migrations (SES, Mailgun, Resend, etc.)
export function getEmailProvider(): EmailProvider {
  // Can be configured from environment in the future, defaults to Nodemailer
  return new NodemailerProvider();
}

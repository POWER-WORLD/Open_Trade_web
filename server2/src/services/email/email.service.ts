import { getEmailProvider } from './email.provider';
import { EmailProvider, SendEmailOptions } from './email.types';
import { logger } from '../../config/logger';
import { AppError } from '../../utils/appError';

export class EmailService {
  private static instance: EmailService;
  private provider: EmailProvider;

  private constructor() {
    this.provider = getEmailProvider();
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  public async verifyConnection(): Promise<boolean> {
    return this.provider.verifyConnection();
  }

  public async sendEmail(options: SendEmailOptions): Promise<unknown> {
    const maxRetries = 1; // 1 retry (2 total attempts) to prevent excessive Render logs
    let attempt = 0;
    let delay = 1000;

    // Mask email for logging privacy
    const maskedEmail = options.to.replace(/(?<=.{2}).(?=[^@]*?@)/g, '*');

    while (attempt <= maxRetries) {
      try {
        attempt++;
        return await this.provider.sendEmail(options);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        
        // Log expected SMTP failures as warnings, omitting full stack trace and keeping secrets hidden
        logger.warn(
          `SMTP attempt ${attempt}/${maxRetries + 1} failed sending email to ${maskedEmail}. Reason: ${errorMessage}`
        );

        if (attempt > maxRetries) {
          // Gracefully throw a 503 error instead of crashing/unhandled exception
          throw new AppError(503, 'Email service temporarily unavailable.');
        }

        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
  }
}

export const emailService = EmailService.getInstance();

// Backward compatibility function export
export async function sendEmail(options: SendEmailOptions): Promise<unknown> {
  return emailService.sendEmail(options);
}

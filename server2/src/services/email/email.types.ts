export type OtpPurpose = 'signup' | 'login' | 'forgot_password' | 'email_verification';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html?: string;
  text: string;
}

export interface EmailProvider {
  sendEmail(options: SendEmailOptions): Promise<unknown>;
  verifyConnection(): Promise<boolean>;
}

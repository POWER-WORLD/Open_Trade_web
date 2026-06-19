import nodemailer from 'nodemailer';
import 'dotenv/config';

async function testEmail() {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD;
  const fromAddress = process.env.EMAIL_FROM || '"openatrade Support" <support@openatrade.com>';

  console.log('Env variables:', { smtpHost, smtpPort, smtpUser, fromAddress });

  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
    console.error('SMTP environment variables are not configured.');
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    console.log('Sending test email to opentradeindia@gmail.com...');
    const info = await transporter.sendMail({
      from: fromAddress,
      to: 'opentradeindia@gmail.com',
      subject: 'Test Email - openatrade',
      text: 'This is a test email from the openatrade platform.',
    });
    console.log('Test email sent successfully!', info.messageId);
  } catch (error) {
    console.error('Error sending test email:', error);
  }
}

testEmail();

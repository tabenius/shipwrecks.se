/**
 * Email Service
 * Handles sending verification and password reset emails
 * Uses nodemailer with SMTP configuration
 */

import nodemailer from 'nodemailer';
import { logger } from '../index.js';

// Email configuration from environment
const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.gmail.com';
const EMAIL_PORT = parseInt(process.env.EMAIL_PORT || '587');
const EMAIL_SECURE = process.env.EMAIL_SECURE === 'true';
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const EMAIL_FROM = process.env.EMAIL_FROM || 'Svenska Vrak <noreply@shipwrecks.se>';
const APP_URL = process.env.APP_URL;
const API_URL = process.env.API_URL;

// Validate required URLs at startup
if (!APP_URL) {
  console.warn('[EMAIL] Warning: APP_URL environment variable is not set. Password reset links will fail.');
}
if (!API_URL) {
  console.warn('[EMAIL] Warning: API_URL environment variable is not set. Verification links will fail.');
}

// Create transporter
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!EMAIL_USER || !EMAIL_PASS) {
    logger.warn('Email credentials not configured. Emails will be logged to console.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_SECURE,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS
    }
  });

  return transporter;
}

/**
 * Send an email
 * Falls back to console logging if SMTP not configured
 */
async function sendEmail({ to, subject, html, text }) {
  const transport = getTransporter();

  if (!transport) {
    // Log email to console for development
    logger.info('=== EMAIL (Development Mode) ===');
    logger.info(`To: ${to}`);
    logger.info(`Subject: ${subject}`);
    logger.info(`Body: ${text || html}`);
    logger.info('================================');
    return { success: true, mode: 'console' };
  }

  try {
    const result = await transport.sendMail({
      from: EMAIL_FROM,
      to,
      subject,
      html,
      text
    });

    logger.info(`Email sent to ${to}: ${subject}`);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    logger.error('Email sending failed:', error);
    throw error;
  }
}

/**
 * Send verification email to new user
 */
export async function sendVerificationEmail(email, verificationToken, displayName) {
  const verifyUrl = `${API_URL}/api/auth/verify-email?token=${verificationToken}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .button { display: inline-block; background: #1e3a5f; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .button:hover { background: #2d5a87; }
    .footer { padding: 20px 30px; background: #f8f9fa; font-size: 12px; color: #666; }
    .link { word-break: break-all; color: #1e3a5f; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Svenska Vrak</h1>
    </div>
    <div class="content">
      <h2>Välkommen${displayName ? `, ${displayName}` : ''}!</h2>
      <p>Tack för att du registrerade dig på Svenska Vrak - utforskaren för skeppsvrak i svenska vatten.</p>
      <p>Klicka på knappen nedan för att verifiera din e-postadress och aktivera ditt konto:</p>
      <p style="text-align: center;">
        <a href="${verifyUrl}" class="button">Verifiera E-post</a>
      </p>
      <p>Eller kopiera och klistra in den här länken i din webbläsare:</p>
      <p class="link">${verifyUrl}</p>
      <p><strong>Denna länk är giltig i 24 timmar.</strong></p>
      <p>Om du inte skapade ett konto på Svenska Vrak kan du ignorera detta e-postmeddelande.</p>
    </div>
    <div class="footer">
      <p>Detta e-postmeddelande skickades av Svenska Vrak. Om du har frågor, kontakta oss på support@shipwrecks.se</p>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
Välkommen${displayName ? `, ${displayName}` : ''}!

Tack för att du registrerade dig på Svenska Vrak - utforskaren för skeppsvrak i svenska vatten.

Verifiera din e-postadress genom att besöka denna länk:
${verifyUrl}

Denna länk är giltig i 24 timmar.

Om du inte skapade ett konto på Svenska Vrak kan du ignorera detta e-postmeddelande.

Svenska Vrak
  `;

  return sendEmail({
    to: email,
    subject: 'Verifiera din e-post - Svenska Vrak',
    html,
    text
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(email, resetToken, displayName) {
  // Password reset goes to frontend which has the reset form
  const resetUrl = `${APP_URL}/reset-password?token=${resetToken}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .button { display: inline-block; background: #1e3a5f; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .button:hover { background: #2d5a87; }
    .footer { padding: 20px 30px; background: #f8f9fa; font-size: 12px; color: #666; }
    .link { word-break: break-all; color: #1e3a5f; }
    .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 6px; margin: 15px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Svenska Vrak</h1>
    </div>
    <div class="content">
      <h2>Återställ lösenord</h2>
      <p>Hej${displayName ? ` ${displayName}` : ''},</p>
      <p>Vi har mottagit en begäran om att återställa lösenordet för ditt konto på Svenska Vrak.</p>
      <p>Klicka på knappen nedan för att skapa ett nytt lösenord:</p>
      <p style="text-align: center;">
        <a href="${resetUrl}" class="button">Återställ Lösenord</a>
      </p>
      <p>Eller kopiera och klistra in den här länken i din webbläsare:</p>
      <p class="link">${resetUrl}</p>
      <p><strong>Denna länk är giltig i 24 timmar.</strong></p>
      <div class="warning">
        <strong>Varning:</strong> Om du inte begärde att återställa ditt lösenord, kan någon försöka komma åt ditt konto. Ignorera detta e-postmeddelande om det inte var du.
      </div>
    </div>
    <div class="footer">
      <p>Detta e-postmeddelande skickades av Svenska Vrak. Om du har frågor, kontakta oss på support@shipwrecks.se</p>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
Återställ lösenord

Hej${displayName ? ` ${displayName}` : ''},

Vi har mottagit en begäran om att återställa lösenordet för ditt konto på Svenska Vrak.

Återställ ditt lösenord genom att besöka denna länk:
${resetUrl}

Denna länk är giltig i 24 timmar.

Varning: Om du inte begärde att återställa ditt lösenord, kan någon försöka komma åt ditt konto. Ignorera detta e-postmeddelande om det inte var du.

Svenska Vrak
  `;

  return sendEmail({
    to: email,
    subject: 'Återställ lösenord - Svenska Vrak',
    html,
    text
  });
}

/**
 * Send welcome email after verification
 */
export async function sendWelcomeEmail(email, displayName) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .button { display: inline-block; background: #1e3a5f; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .feature { display: flex; margin: 15px 0; }
    .feature-icon { width: 40px; text-align: center; font-size: 24px; }
    .feature-text { flex: 1; }
    .footer { padding: 20px 30px; background: #f8f9fa; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Svenska Vrak</h1>
    </div>
    <div class="content">
      <h2>Ditt konto är aktiverat!</h2>
      <p>Hej${displayName ? ` ${displayName}` : ''},</p>
      <p>Tack för att du verifierade din e-post! Ditt konto är nu fullt aktiverat.</p>
      <p>Med ditt konto kan du:</p>
      <div class="feature">
        <div class="feature-icon">📝</div>
        <div class="feature-text"><strong>Lägga till anteckningar</strong> - Spara dina egna observationer om vrak</div>
      </div>
      <div class="feature">
        <div class="feature-icon">⭐</div>
        <div class="feature-text"><strong>Markera favoriter</strong> - Spara vrak du vill återkomma till</div>
      </div>
      <div class="feature">
        <div class="feature-icon">🗺️</div>
        <div class="feature-text"><strong>Planera dykrutter</strong> - Skapa och spara rutter mellan vrak</div>
      </div>
      <div class="feature">
        <div class="feature-icon">📸</div>
        <div class="feature-text"><strong>Lägga till bilder</strong> - Dela dina undervattensfotografier</div>
      </div>
      <p style="text-align: center;">
        <a href="${APP_URL}" class="button">Börja Utforska</a>
      </p>
    </div>
    <div class="footer">
      <p>Svenska Vrak - Utforska över 17 000 skeppsvrak i svenska vatten</p>
    </div>
  </div>
</body>
</html>
  `;

  const text = `
Ditt konto är aktiverat!

Hej${displayName ? ` ${displayName}` : ''},

Tack för att du verifierade din e-post! Ditt konto är nu fullt aktiverat.

Med ditt konto kan du:
- Lägga till anteckningar om vrak
- Markera favoriter
- Planera dykrutter
- Lägga till bilder

Börja utforska: ${APP_URL}

Svenska Vrak - Utforska över 17 000 skeppsvrak i svenska vatten
  `;

  return sendEmail({
    to: email,
    subject: 'Välkommen till Svenska Vrak!',
    html,
    text
  });
}

export default {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail
};

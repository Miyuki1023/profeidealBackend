import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly smtpConfigured: boolean;
  private readonly fromAddress: string;
  private readonly isProduction: boolean;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT', 587);
    const secure = this.configService.get<string>('SMTP_SECURE') === 'true';
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');
    this.isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    this.fromAddress = this.configService.get<string>(
      'SMTP_FROM',
      'Ideal Teacher <no-reply@idealteacher.local>',
    );

    const hasRealHost =
      Boolean(host) &&
      host !== 'smtp.example.com' &&
      Boolean(user) &&
      Boolean(pass) &&
      pass !== 'replace-with-smtp-password';

    this.smtpConfigured = hasRealHost;

    if (this.smtpConfigured) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      });
    } else {
      // Controlled non-network transport for local/test environments without leaking secrets
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  async sendPasswordResetCode(params: {
    to: string;
    nombre: string;
    code: string;
    ttlMinutes: number;
  }): Promise<void> {
    if (!this.smtpConfigured && this.isProduction) {
      throw new ServiceUnavailableException(
        'El servicio de correo SMTP no está configurado en producción.',
      );
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #1e293b;">Recuperación de contraseña - Ideal Teacher</h2>
        <p>Hola <strong>${params.nombre}</strong>,</p>
        <p>Recibimos una solicitud para restablecer tu contraseña. Usa el siguiente código de verificación:</p>
        <div style="margin: 24px 0; padding: 16px; background: #f1f5f9; border-radius: 10px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0f172a;">
          ${params.code}
        </div>
        <p>Este código expirará en <strong>${params.ttlMinutes} minutos</strong> y solo puede usarse una vez.</p>
        <p style="color: #64748b; font-size: 13px;">Si no solicitaste este cambio, puedes ignorar este correo.</p>
      </div>
    `;

    await this.transporter.sendMail({
      from: this.fromAddress,
      to: params.to,
      subject: 'Código de recuperación de contraseña - Ideal Teacher',
      text: `Hola ${params.nombre}, tu código de verificación es ${params.code}. Expira en ${params.ttlMinutes} minutos.`,
      html,
    });

    if (!this.smtpConfigured) {
      this.logger.warn(
        `SMTP no configurado; envío simulado vía jsonTransport en entorno no productivo para ${params.to}`,
      );
    }
  }
}

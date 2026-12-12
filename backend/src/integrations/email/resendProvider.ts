import { Resend } from 'resend';
import { formatDateIST, formatINR } from '@hoardspace/shared';
import { env } from '../../config/env';

export interface EmailSendPayload {
  to: string;
  subject: string;
  html: string;
}

export interface EmailSendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface ContractExpiryEmailContext {
  recipientName: string;
  recipientRole: 'ADVERTISER' | 'OWNER' | 'ADMIN';
  clientName: string;
  contractNumber: string;
  hoardingCode: string;
  hoardingTitle: string;
  location: string;
  startDate: Date | string;
  expiryDate: Date | string;
  remainingDays: number;
  contractAmount: number;
  supportEmail: string;
  supportPhone: string;
}

export function renderContractExpiryTemplate(ctx: ContractExpiryEmailContext): {
  subject: string;
  html: string;
} {
  const statusBadge =
    ctx.remainingDays < 0
      ? `OVERDUE (${Math.abs(ctx.remainingDays)} days past expiry)`
      : ctx.remainingDays === 0
      ? 'EXPIRING TODAY'
      : `EXPIRING IN ${ctx.remainingDays} DAYS`;

  const badgeColor =
    ctx.remainingDays <= 7 ? '#DC2626' : ctx.remainingDays <= 30 ? '#D97706' : '#2563EB';

  const subject = `[HoardSpace] ${statusBadge}: Contract ${ctx.contractNumber} (${ctx.hoardingCode})`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background:#0F172A;padding:24px 32px;color:#FFFFFF;">
              <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">HoardSpace</div>
              <div style="font-size:13px;color:#94A3B8;margin-top:4px;">Outdoor Advertising Contract Lifecycle Alert</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${badgeColor};color:#FFFFFF;font-size:12px;font-weight:700;">
                ${statusBadge}
              </span>
              <h2 style="margin:20px 0 8px;font-size:20px;color:#0F172A;">Hello ${ctx.recipientName},</h2>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
                This is an automated contract monitoring notice (${ctx.recipientRole}) regarding the outdoor hoarding contract below.
              </p>

              <table width="100%" cellpadding="10" cellspacing="0" style="border:1px solid #E2E8F0;border-radius:8px;background:#F8FAFC;font-size:14px;">
                <tr><td style="color:#64748B;width:42%;">Client</td><td style="font-weight:600;">${ctx.clientName}</td></tr>
                <tr><td style="color:#64748B;">Contract ID</td><td style="font-weight:600;">${ctx.contractNumber}</td></tr>
                <tr><td style="color:#64748B;">Hoarding ID</td><td style="font-weight:600;">${ctx.hoardingCode} — ${ctx.hoardingTitle}</td></tr>
                <tr><td style="color:#64748B;">Location</td><td>${ctx.location}</td></tr>
                <tr><td style="color:#64748B;">Start Date</td><td>${formatDateIST(ctx.startDate)}</td></tr>
                <tr><td style="color:#64748B;">Expiry Date</td><td style="font-weight:600;color:${badgeColor};">${formatDateIST(ctx.expiryDate)}</td></tr>
                <tr><td style="color:#64748B;">Remaining Days</td><td style="font-weight:700;">${ctx.remainingDays} days</td></tr>
                <tr><td style="color:#64748B;">Contract Amount</td><td style="font-weight:700;">${formatINR(ctx.contractAmount)}</td></tr>
              </table>

              <div style="margin-top:24px;padding:16px;border-left:4px solid #2563EB;background:#EFF6FF;border-radius:4px;">
                <strong style="font-size:14px;color:#1E3A8A;">Renewal Instructions</strong>
                <p style="margin:6px 0 0;font-size:13px;line-height:1.5;color:#1E40AF;">
                  Please log into your HoardSpace dashboard to confirm renewal terms, upload updated creative schedules, or coordinate with our contract desk before the expiry date to avoid losing site priority.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
              Platform Contact: ${ctx.supportEmail} | ${ctx.supportPhone} <br/>
              Timezone: Asia/Kolkata (IST)
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html };
}

class ResendEmailProvider {
  private client: Resend | null;

  constructor() {
    this.client = env.resendApiKey ? new Resend(env.resendApiKey) : null;
  }

  async send(payload: EmailSendPayload): Promise<EmailSendResult> {
    if (!payload.to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.to)) {
      return { success: false, error: `Invalid recipient email address: ${payload.to}` };
    }

    if (!this.client) {
      // Clean development/test transport log when RESEND_API_KEY is not yet configured
      return {
        success: true,
        providerMessageId: `mock_resend_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      };
    }

    try {
      const response = await this.client.emails.send({
        from: env.emailFrom,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      });

      if (response.error) {
        return { success: false, error: response.error.message };
      }

      return {
        success: true,
        providerMessageId: response.data?.id,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown Resend API error',
      };
    }
  }
}

export const emailProvider = new ResendEmailProvider();

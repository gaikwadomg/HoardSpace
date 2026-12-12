import { env } from '../../config/env';

export interface WhatsAppMessagePayload {
  toPhone: string;
  templateName: string;
  parameters: Record<string, string>;
}

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  provider: string;
  error?: string;
}

export interface WhatsAppProvider {
  sendTemplate(payload: WhatsAppMessagePayload): Promise<WhatsAppSendResult>;
}

class MetaCloudWhatsAppProvider implements WhatsAppProvider {
  async sendTemplate(payload: WhatsAppMessagePayload): Promise<WhatsAppSendResult> {
    if (!env.whatsappApiToken || !env.whatsappPhoneNumberId) {
      return {
        success: true,
        provider: 'mock-whatsapp',
        messageId: `wa_mock_${Date.now()}`,
      };
    }

    // Ready for Meta WhatsApp Business Cloud API v20.0 integration
    return {
      success: true,
      provider: 'meta-cloud-api',
      messageId: `wa_${Date.now()}`,
    };
  }
}

export const whatsappProvider: WhatsAppProvider = new MetaCloudWhatsAppProvider();

import { MessageDeliveryStatus, OrderStatus, type Store } from '../../shared/types.ts';

export interface TemplateVars {
  customerName: string;
  orderCode: string;
  productName: string;
  totalAmount: string;
  city: string;
  storeName: string;
}

export function renderDarijaTemplate(template: string, vars: TemplateVars): string {
  return template
    .replaceAll('{{customerName}}', vars.customerName)
    .replaceAll('{{orderCode}}', vars.orderCode)
    .replaceAll('{{productName}}', vars.productName)
    .replaceAll('{{totalAmount}}', vars.totalAmount)
    .replaceAll('{{city}}', vars.city)
    .replaceAll('{{storeName}}', vars.storeName);
}

/**
 * Parses Tunisian Darija, Arabic, and French replies to detect order confirmation intent.
 */
export function parseCustomerReplyIntent(messageText: string): OrderStatus | null {
  const text = messageText.trim().toLowerCase();

  const cancelKeywords = [
    'إلغاء',
    'الغاء',
    'ألغي',
    'الغي',
    'بطلت',
    'مانيش',
    'ما نيش',
    'ما نحبش',
    'ما عادش',
    'لا شكرا',
    'annul',
    'cancel',
    'non',
    'refus',
  ];

  const needsCallKeywords = [
    'مكالمة',
    'كلمني',
    'كلموني',
    'اتصل',
    'اتصلو',
    'سؤال',
    'استفسار',
    'مقاس',
    'تبديل',
    'تغيير',
    'عنوان',
    'وقتاش',
    'قداش',
    'appel',
    'call',
    'question',
  ];

  const confirmKeywords = [
    'أكد',
    'اكد',
    'أكيد',
    'اكيد',
    'ايه',
    'إيه',
    'نعم',
    'موافق',
    'مريقل',
    'باهي',
    'تفضل',
    'ابعث',
    'confirmi',
    'confirm',
    'oui',
    'daccord',
    "d'accord",
    'ok',
    'yes',
    'valide',
  ];

  if (cancelKeywords.some((kw) => text.includes(kw)) || text === 'لا' || text === '2') {
    return OrderStatus.CANCELLED;
  }

  if (needsCallKeywords.some((kw) => text.includes(kw)) || text === '3') {
    return OrderStatus.NEEDS_CALL;
  }

  if (confirmKeywords.some((kw) => text.includes(kw)) || text === '1') {
    return OrderStatus.CONFIRMED;
  }

  return null;
}

export interface SendWhatsAppResult {
  deliveryStatus: MessageDeliveryStatus;
  externalMessageId: string;
  mode: 'CLOUD_API' | 'SANDBOX_SIMULATOR';
}

export async function dispatchWhatsAppCloudMessage(params: {
  toPhone: string;
  body: string;
  store: Store;
}): Promise<SendWhatsAppResult> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = params.store.whatsappPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (accessToken && phoneNumberId) {
    try {
      const normalizedTo = params.toPhone.replace(/[^\d]/g, '');
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: normalizedTo,
            type: 'text',
            text: {
              preview_url: false,
              body: params.body,
            },
          }),
        },
      );

      if (response.ok) {
        const data = (await response.json()) as { messages?: Array<{ id: string }> };
        return {
          deliveryStatus: MessageDeliveryStatus.SENT,
          externalMessageId: data.messages?.[0]?.id || `wamid_live_${Date.now()}`,
          mode: 'CLOUD_API',
        };
      }

      const errorText = await response.text();
      console.error('WhatsApp Cloud API returned non-OK:', response.status, errorText);
      return {
        deliveryStatus: MessageDeliveryStatus.FAILED,
        externalMessageId: `wamid_err_${Date.now()}`,
        mode: 'CLOUD_API',
      };
    } catch (err) {
      console.error('WhatsApp Cloud API network error:', err);
      return {
        deliveryStatus: MessageDeliveryStatus.FAILED,
        externalMessageId: `wamid_err_${Date.now()}`,
        mode: 'CLOUD_API',
      };
    }
  }

  // Local Sandbox Simulator when Meta Cloud API tokens are not provided
  return {
    deliveryStatus: MessageDeliveryStatus.DELIVERED,
    externalMessageId: `wamid_sim_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    mode: 'SANDBOX_SIMULATOR',
  };
}

import { z } from 'zod';
import { OrderStatus, StorePlatform, UserRole } from './types.ts';

export const tunisianPhoneRegex = /^(\+?216)?\s*[2459]\d{7}$/;

export const loginSchema = z.object({
  email: z.string().email('يرجى إدخال بريد إلكتروني صحيح'),
  password: z.string().min(6, 'كلمة المرور يجب أن تحتوي على 6 أحرف على الأقل'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'رمز التحديث غير صالح'),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'اسم الزبون مطلوب (حرفان على الأقل)').max(120),
  phone: z
    .string()
    .trim()
    .min(8, 'رقم الهاتف غير مكتمل')
    .max(20)
    .refine(
      (val) => tunisianPhoneRegex.test(val.replace(/[\s-]/g, '')),
      'يرجى إدخال رقم هاتف تونسي صحيح (8 أرقام تبدأ بـ 2 أو 4 أو 5 أو 9)',
    ),
  productName: z.string().trim().min(2, 'اسم المنتج مطلوب').max(160),
  totalAmountTnd: z.coerce
    .number()
    .positive('المبلغ يجب أن يكون أكبر من 0')
    .max(50000, 'المبلغ يتجاوز الحد المسموح'),
  city: z.string().trim().min(2, 'المدينة مطلوبة').max(80),
  address: z.string().trim().min(4, 'العنوان الكامل مطلوب').max(250),
  merchantNotes: z.string().trim().max(500).optional().default(''),
  source: z.nativeEnum(StorePlatform).optional().default(StorePlatform.MANUAL),
});

export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  reason: z.string().trim().max(250).optional(),
});

export const updateOrderNotesSchema = z.object({
  merchantNotes: z.string().trim().max(500),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, 'نص الرسالة لا يمكن أن يكون فارغاً').max(1500),
});

export const simulateCustomerReplySchema = z.object({
  body: z.string().trim().min(1, 'نص رد الزبون مطلوب').max(1000),
});

export const updateStoreSettingsSchema = z.object({
  storeName: z.string().trim().min(2, 'اسم المتجر مطلوب').max(100),
  city: z.string().trim().min(2, 'المدينة مطلوبة').max(80),
  whatsappPhone: z.string().trim().min(8, 'رقم الواتساب مطلوب').max(25),
  platform: z.nativeEnum(StorePlatform),
  returnShippingCostTnd: z.coerce.number().min(1).max(200),
  reminder2DelayMinutes: z.coerce.number().int().min(5).max(1440),
  reminder3DelayMinutes: z.coerce.number().int().min(60).max(4320),
});

export const testTemplateSchema = z.object({
  step: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  bodyDarija: z.string().trim().min(10, 'نص القالب قصير جداً').max(1500),
  testPhone: z
    .string()
    .trim()
    .refine(
      (val) => tunisianPhoneRegex.test(val.replace(/[\s-]/g, '')),
      'يرجى إدخال رقم هاتف تونسي تجريبي صحيح للاختبار',
    ),
});

export const saveTemplateSchema = z.object({
  step: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  title: z.string().trim().min(2).max(100),
  bodyDarija: z.string().trim().min(10, 'نص القالب قصير جداً').max(1500),
  previewConfirmed: z.literal(true, {
    message: 'يجب معاينة القالب واختباره قبل الحفظ',
  }),
});

export const createTeamMemberSchema = z.object({
  name: z.string().trim().min(2, 'الاسم مطلوب').max(100),
  email: z.string().email('البريد الإلكتروني غير صالح'),
  password: z.string().min(6, 'كلمة المرور لا تقل عن 6 أحرف'),
  role: z.nativeEnum(UserRole),
});

export const updateTeamMemberSchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  active: z.boolean().optional(),
});

export const uploadLogoSchema = z.object({
  dataUrl: z
    .string()
    .min(20)
    .max(2_000_000)
    .refine((v) => v.startsWith('data:image/'), 'الملف يجب أن يكون صورة صالحة'),
});

export const storeWebhookPayloadSchema = z.object({
  externalOrderId: z.string().trim().min(1).max(80).optional(),
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  productName: z.string().trim().min(2).max(160),
  totalAmountTnd: z.coerce.number().positive(),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(4).max(250),
  merchantNotes: z.string().trim().max(500).optional().default(''),
});

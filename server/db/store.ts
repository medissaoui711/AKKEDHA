import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  MessageDeliveryStatus,
  MessageDirection,
  OrderStatus,
  ReminderJobStatus,
  StorePlatform,
  UserRole,
  type ConversationThread,
  type Customer,
  type DashboardSummary,
  type Merchant,
  type Order,
  type OrderStatusHistory,
  type OrderWithRelations,
  type ReminderJob,
  type ReportDaily,
  type ReportsSummary,
  type Store,
  type User,
  type UserRecord,
  type WhatsAppMessage,
  type WhatsAppTemplate,
} from '../../shared/types.ts';
import { hashPassword } from '../services/auth.service.ts';

export interface AkkedhaDatabase {
  merchants: Merchant[];
  stores: Store[];
  users: UserRecord[];
  customers: Customer[];
  orders: Order[];
  orderStatusHistories: OrderStatusHistory[];
  whatsappMessages: WhatsAppMessage[];
  whatsappTemplates: WhatsAppTemplate[];
  reminderJobs: ReminderJob[];
  reportDailies: ReportDaily[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'akkedha-db.json');

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+216')) return cleaned;
  if (cleaned.startsWith('216') && cleaned.length === 11) return `+${cleaned}`;
  if (cleaned.length === 8) return `+216${cleaned}`;
  return cleaned;
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function hoursFromNowIso(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function buildSeedDatabase(): AkkedhaDatabase {
  const now = new Date().toISOString();
  const merchantId = 'merch_akkedha_tn';
  const storeId = 'store_sneakers_tn';

  const merchant: Merchant = {
    id: merchantId,
    name: 'متجر أكدها — Sneakers.Tn',
    ownerName: 'محمد الأحمد',
    email: 'mohamed@akkedha.tn',
    phone: '+216 55 123 456',
    city: 'تونس العاصمة',
    licenseType: 'ONE_TIME_OWNED',
    returnShippingCostTnd: 12,
    createdAt: hoursAgoIso(240),
    updatedAt: now,
  };

  const store: Store = {
    id: storeId,
    merchantId,
    name: 'Sneakers.Tn',
    logoUrl: null,
    whatsappPhone: '+216 55 123 456',
    whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || null,
    city: 'تونس العاصمة',
    platform: StorePlatform.CUSTOM_WEBHOOK,
    webhookSecret: 'whsec_akkedha_tn_98f2a4c7',
    reminder2DelayMinutes: 120,
    reminder3DelayMinutes: 1440,
    maxConfirmationMessages: 3,
    stopReminderOnReply: true,
    deletedAt: null,
    createdAt: hoursAgoIso(240),
    updatedAt: now,
  };

  const ownerCreds = hashPassword('Akkedha2026!');
  const managerCreds = hashPassword('Akkedha2026!');
  const agentCreds = hashPassword('Akkedha2026!');

  const users: UserRecord[] = [
    {
      id: 'user_owner_1',
      merchantId,
      name: 'محمد الأحمد',
      email: 'mohamed@akkedha.tn',
      role: UserRole.OWNER,
      active: true,
      passwordHash: ownerCreds.hash,
      passwordSalt: ownerCreds.salt,
      deletedAt: null,
      createdAt: hoursAgoIso(240),
      updatedAt: now,
    },
    {
      id: 'user_manager_2',
      merchantId,
      name: 'أمين بن صالح',
      email: 'amine@akkedha.tn',
      role: UserRole.MANAGER,
      active: true,
      passwordHash: managerCreds.hash,
      passwordSalt: managerCreds.salt,
      deletedAt: null,
      createdAt: hoursAgoIso(180),
      updatedAt: now,
    },
    {
      id: 'user_agent_3',
      merchantId,
      name: 'سلمى التونسي',
      email: 'salma@akkedha.tn',
      role: UserRole.AGENT,
      active: true,
      passwordHash: agentCreds.hash,
      passwordSalt: agentCreds.salt,
      deletedAt: null,
      createdAt: hoursAgoIso(120),
      updatedAt: now,
    },
  ];

  const customers: Customer[] = [
    {
      id: 'cust_sara',
      merchantId,
      name: 'سارة محمد',
      phone: '+21623456789',
      city: 'تونس العاصمة',
      address: 'شارع الحبيب بورقيبة، عمارة 14، تونس',
      totalOrders: 0,
      confirmedOrders: 0,
      cancelledOrders: 0,
      pendingOrders: 0,
      confirmationRate: 100,
      cancellationRate: 0,
      isHighCancellationRisk: false,
      deletedAt: null,
      createdAt: hoursAgoIso(200),
      updatedAt: now,
    },
    {
      id: 'cust_khaled',
      merchantId,
      name: 'خالد العتيبي',
      phone: '+21654987321',
      city: 'صفاقس',
      address: 'طريق قرمدة كلم 4، صفاقس',
      totalOrders: 0,
      confirmedOrders: 0,
      cancelledOrders: 0,
      pendingOrders: 0,
      confirmationRate: 67,
      cancellationRate: 33,
      isHighCancellationRisk: false,
      deletedAt: null,
      createdAt: hoursAgoIso(180),
      updatedAt: now,
    },
    {
      id: 'cust_noura',
      merchantId,
      name: 'نورة السالم',
      phone: '+21698765432',
      city: 'سوسة',
      address: 'حي خزامة الشرقية، سوسة',
      totalOrders: 0,
      confirmedOrders: 0,
      cancelledOrders: 0,
      pendingOrders: 0,
      confirmationRate: 100,
      cancellationRate: 0,
      isHighCancellationRisk: false,
      deletedAt: null,
      createdAt: hoursAgoIso(150),
      updatedAt: now,
    },
    {
      id: 'cust_youssef',
      merchantId,
      name: 'يوسف بن علي',
      phone: '+21621782345',
      city: 'القيروان',
      address: 'نهج ابن الجزار، القيروان',
      totalOrders: 0,
      confirmedOrders: 0,
      cancelledOrders: 0,
      pendingOrders: 0,
      confirmationRate: 33,
      cancellationRate: 67,
      isHighCancellationRisk: true,
      deletedAt: null,
      createdAt: hoursAgoIso(140),
      updatedAt: now,
    },
    {
      id: 'cust_mariem',
      merchantId,
      name: 'مريم الحربي',
      phone: '+21652148963',
      city: 'بنزرت',
      address: 'شارع فرحات حشاد، بنزرت',
      totalOrders: 0,
      confirmedOrders: 0,
      cancelledOrders: 0,
      pendingOrders: 0,
      confirmationRate: 100,
      cancellationRate: 0,
      isHighCancellationRisk: false,
      deletedAt: null,
      createdAt: hoursAgoIso(110),
      updatedAt: now,
    },
  ];

  const templates: WhatsAppTemplate[] = [
    {
      id: 'tpl_step_1',
      merchantId,
      step: 1,
      title: 'رسالة التأكيد الأولى (فوراً عند وصول الطلب)',
      bodyDarija:
        'أكدها: سلام {{customerName}}، شكراً على طلبك #{{orderCode}} ({{productName}}). المبلغ الكامل {{totalAmount}} ت.د شامل الشحن إلى {{city}}. أكّد طلبك باش نبعثوهولك اليوم (أكتب: أكد أو إلغاء).',
      previewTestedAt: hoursAgoIso(48),
      lastTestPhone: '+21655123456',
      createdAt: hoursAgoIso(240),
      updatedAt: now,
    },
    {
      id: 'tpl_step_2',
      merchantId,
      step: 2,
      title: 'التذكير الأول (بعد ساعتين)',
      bodyDarija:
        'تذكير من {{storeName}}: مازلنا نستنّاو تأكيد طلبك #{{orderCode}} ({{productName}} - {{totalAmount}} ت.د). جاوبنا بكلمة "أكد" باش نخرّجو الشحنة لـ {{city}}، أو "إلغاء" كان بدّلت رايك.',
      previewTestedAt: hoursAgoIso(48),
      lastTestPhone: '+21655123456',
      createdAt: hoursAgoIso(240),
      updatedAt: now,
    },
    {
      id: 'tpl_step_3',
      merchantId,
      step: 3,
      title: 'التذكير النهائي (اليوم التالي — رسالة أخيرة)',
      bodyDarija:
        'آخر تذكير لطلبك #{{orderCode}} من {{storeName}}: كان ما زلت مهتم بـ {{productName}} ({{totalAmount}} ت.د)، ابعثلنا "أكد" قبل ما يتلغى الطلب أوتوماتيكياً.',
      previewTestedAt: hoursAgoIso(48),
      lastTestPhone: '+21655123456',
      createdAt: hoursAgoIso(240),
      updatedAt: now,
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord_10485',
      merchantId,
      storeId,
      customerId: 'cust_sara',
      orderCode: 'AK-10485',
      productName: 'حذاء رياضي كلاسيك — مقاس 38',
      totalAmountTnd: 185,
      shippingCostSavedTnd: 0,
      city: 'تونس العاصمة',
      address: 'شارع الحبيب بورقيبة، عمارة 14، تونس',
      merchantNotes: 'يفضل التوصيل بعد الساعة 14:00',
      source: StorePlatform.CUSTOM_WEBHOOK,
      status: OrderStatus.PENDING_CONFIRMATION,
      confirmationMessagesSent: 2,
      customerReplied: false,
      confirmedAt: null,
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(5.5),
      updatedAt: hoursAgoIso(3.5),
    },
    {
      id: 'ord_10487',
      merchantId,
      storeId,
      customerId: 'cust_khaled',
      orderCode: 'AK-10487',
      productName: 'ساعة يد رياضية مقاومة للماء',
      totalAmountTnd: 320,
      shippingCostSavedTnd: 0,
      city: 'صفاقس',
      address: 'طريق قرمدة كلم 4، صفاقس',
      merchantNotes: '',
      source: StorePlatform.SHOPIFY,
      status: OrderStatus.PENDING_CONFIRMATION,
      confirmationMessagesSent: 1,
      customerReplied: false,
      confirmedAt: null,
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(3.2),
      updatedAt: hoursAgoIso(3.2),
    },
    {
      id: 'ord_10489',
      merchantId,
      storeId,
      customerId: 'cust_noura',
      orderCode: 'AK-10489',
      productName: 'حقيبة جلد طبيعي — لون بني',
      totalAmountTnd: 95,
      shippingCostSavedTnd: 0,
      city: 'سوسة',
      address: 'حي خزامة الشرقية، سوسة',
      merchantNotes: 'طلب هدية',
      source: StorePlatform.MANUAL,
      status: OrderStatus.PENDING_CONFIRMATION,
      confirmationMessagesSent: 1,
      customerReplied: false,
      confirmedAt: null,
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(1.1),
      updatedAt: hoursAgoIso(1.1),
    },
    {
      id: 'ord_10490',
      merchantId,
      storeId,
      customerId: 'cust_youssef',
      orderCode: 'AK-10490',
      productName: 'قميص قطني صيفي — مقاس L',
      totalAmountTnd: 112,
      shippingCostSavedTnd: 0,
      city: 'القيروان',
      address: 'نهج ابن الجزار، القيروان',
      merchantNotes: 'تنبيه: الزبون لديه إلغاءات سابقة',
      source: StorePlatform.CUSTOM_WEBHOOK,
      status: OrderStatus.NEEDS_CALL,
      confirmationMessagesSent: 1,
      customerReplied: true,
      confirmedAt: null,
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(6.0),
      updatedAt: hoursAgoIso(4.8),
    },
    {
      id: 'ord_10491',
      merchantId,
      storeId,
      customerId: 'cust_sara',
      orderCode: 'AK-10491',
      productName: 'حذاء رياضي أبيض Sneakers Classic',
      totalAmountTnd: 219,
      shippingCostSavedTnd: 0,
      city: 'تونس العاصمة',
      address: 'شارع الحبيب بورقيبة، عمارة 14، تونس',
      merchantNotes: '',
      source: StorePlatform.CUSTOM_WEBHOOK,
      status: OrderStatus.CONFIRMED,
      confirmationMessagesSent: 1,
      customerReplied: true,
      confirmedAt: hoursAgoIso(16),
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(18),
      updatedAt: hoursAgoIso(16),
    },
    {
      id: 'ord_10492',
      merchantId,
      storeId,
      customerId: 'cust_mariem',
      orderCode: 'AK-10492',
      productName: 'عطر نسائي فاخر 100 مل',
      totalAmountTnd: 165,
      shippingCostSavedTnd: 0,
      city: 'بنزرت',
      address: 'شارع فرحات حشاد، بنزرت',
      merchantNotes: '',
      source: StorePlatform.SALLA,
      status: OrderStatus.CONFIRMED,
      confirmationMessagesSent: 1,
      customerReplied: true,
      confirmedAt: hoursAgoIso(22),
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(24),
      updatedAt: hoursAgoIso(22),
    },
    {
      id: 'ord_10493',
      merchantId,
      storeId,
      customerId: 'cust_noura',
      orderCode: 'AK-10493',
      productName: 'نظارات شمسية كلاسيكية',
      totalAmountTnd: 89,
      shippingCostSavedTnd: 0,
      city: 'سوسة',
      address: 'حي خزامة الشرقية، سوسة',
      merchantNotes: '',
      source: StorePlatform.MANUAL,
      status: OrderStatus.CONFIRMED,
      confirmationMessagesSent: 2,
      customerReplied: true,
      confirmedAt: hoursAgoIso(36),
      cancelledAt: null,
      deletedAt: null,
      createdAt: hoursAgoIso(40),
      updatedAt: hoursAgoIso(36),
    },
    {
      id: 'ord_10494',
      merchantId,
      storeId,
      customerId: 'cust_youssef',
      orderCode: 'AK-10494',
      productName: 'سماعات بلوتوث لاسلكية Pro',
      totalAmountTnd: 145,
      shippingCostSavedTnd: 12,
      city: 'القيروان',
      address: 'نهج ابن الجزار، القيروان',
      merchantNotes: 'ألغى الزبون قبل الشحن — تم توفير مصاريف الشحن المرتجع',
      source: StorePlatform.CUSTOM_WEBHOOK,
      status: OrderStatus.CANCELLED,
      confirmationMessagesSent: 1,
      customerReplied: true,
      confirmedAt: null,
      cancelledAt: hoursAgoIso(29),
      deletedAt: null,
      createdAt: hoursAgoIso(30),
      updatedAt: hoursAgoIso(29),
    },
    {
      id: 'ord_10495',
      merchantId,
      storeId,
      customerId: 'cust_khaled',
      orderCode: 'AK-10495',
      productName: 'جاكيت شتوي مقاوم للمطر',
      totalAmountTnd: 240,
      shippingCostSavedTnd: 12,
      city: 'صفاقس',
      address: 'طريق قرمدة كلم 4، صفاقس',
      merchantNotes: 'طلب إلغاء بسبب تغيير المقاس',
      source: StorePlatform.SHOPIFY,
      status: OrderStatus.CANCELLED,
      confirmationMessagesSent: 2,
      customerReplied: true,
      confirmedAt: null,
      cancelledAt: hoursAgoIso(46),
      deletedAt: null,
      createdAt: hoursAgoIso(50),
      updatedAt: hoursAgoIso(46),
    },
  ];

  const orderStatusHistories: OrderStatusHistory[] = [
    {
      id: 'hist_1',
      orderId: 'ord_10485',
      fromStatus: null,
      toStatus: OrderStatus.PENDING_CONFIRMATION,
      reason: 'تم استقبال الطلب من المتجر وإرسال رسالة التأكيد الأولى بالدارجة التونسية',
      actorType: 'SYSTEM',
      actorName: 'نظام أكدها',
      createdAt: hoursAgoIso(5.5),
      updatedAt: hoursAgoIso(5.5),
    },
    {
      id: 'hist_2',
      orderId: 'ord_10487',
      fromStatus: null,
      toStatus: OrderStatus.PENDING_CONFIRMATION,
      reason: 'تم استقبال الطلب من Shopify وإرسال رسالة التأكيد عبر واتساب',
      actorType: 'SYSTEM',
      actorName: 'نظام أكدها',
      createdAt: hoursAgoIso(3.2),
      updatedAt: hoursAgoIso(3.2),
    },
    {
      id: 'hist_3',
      orderId: 'ord_10489',
      fromStatus: null,
      toStatus: OrderStatus.PENDING_CONFIRMATION,
      reason: 'إضافة يدوية من التاجر وإرسال رسالة التأكيد فوراً',
      actorType: 'MERCHANT_USER',
      actorName: 'محمد الأحمد',
      createdAt: hoursAgoIso(1.1),
      updatedAt: hoursAgoIso(1.1),
    },
    {
      id: 'hist_4',
      orderId: 'ord_10490',
      fromStatus: null,
      toStatus: OrderStatus.PENDING_CONFIRMATION,
      reason: 'تم استقبال الطلب وإرسال رسالة التأكيد الأولى',
      actorType: 'SYSTEM',
      actorName: 'نظام أكدها',
      createdAt: hoursAgoIso(6.0),
      updatedAt: hoursAgoIso(6.0),
    },
    {
      id: 'hist_5',
      orderId: 'ord_10490',
      fromStatus: OrderStatus.PENDING_CONFIRMATION,
      toStatus: OrderStatus.NEEDS_CALL,
      reason: 'طلب الزبون مكالمة للاستفسار عن المقاس — تم إيقاف التذكير التلقائي',
      actorType: 'CUSTOMER_WHATSAPP',
      actorName: 'يوسف بن علي',
      createdAt: hoursAgoIso(4.8),
      updatedAt: hoursAgoIso(4.8),
    },
    {
      id: 'hist_6',
      orderId: 'ord_10491',
      fromStatus: null,
      toStatus: OrderStatus.PENDING_CONFIRMATION,
      reason: 'تم استقبال الطلب وإرسال رسالة التأكيد الأولى',
      actorType: 'SYSTEM',
      actorName: 'نظام أكدها',
      createdAt: hoursAgoIso(18),
      updatedAt: hoursAgoIso(18),
    },
    {
      id: 'hist_7',
      orderId: 'ord_10491',
      fromStatus: OrderStatus.PENDING_CONFIRMATION,
      toStatus: OrderStatus.CONFIRMED,
      reason: 'أكد الزبون الطلب عبر واتساب — توقف التذكير فوراً',
      actorType: 'CUSTOMER_WHATSAPP',
      actorName: 'سارة محمد',
      createdAt: hoursAgoIso(16),
      updatedAt: hoursAgoIso(16),
    },
    {
      id: 'hist_8',
      orderId: 'ord_10494',
      fromStatus: null,
      toStatus: OrderStatus.PENDING_CONFIRMATION,
      reason: 'تم استقبال الطلب وإرسال رسالة التأكيد الأولى',
      actorType: 'SYSTEM',
      actorName: 'نظام أكدها',
      createdAt: hoursAgoIso(30),
      updatedAt: hoursAgoIso(30),
    },
    {
      id: 'hist_9',
      orderId: 'ord_10494',
      fromStatus: OrderStatus.PENDING_CONFIRMATION,
      toStatus: OrderStatus.CANCELLED,
      reason: 'ألغى الزبون الطلب عبر واتساب قبل الشحن — تم توفير 12 ت.د مصاريف شحن مرتجع',
      actorType: 'CUSTOMER_WHATSAPP',
      actorName: 'يوسف بن علي',
      createdAt: hoursAgoIso(29),
      updatedAt: hoursAgoIso(29),
    },
  ];

  const whatsappMessages: WhatsAppMessage[] = [
    {
      id: 'msg_1',
      merchantId,
      orderId: 'ord_10485',
      customerId: 'cust_sara',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام سارة محمد، شكراً على طلبك #AK-10485 (حذاء رياضي كلاسيك — مقاس 38). المبلغ الكامل 185 ت.د شامل الشحن إلى تونس العاصمة. أكّد طلبك باش نبعثوهولك اليوم (أكتب: أكد أو إلغاء).',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_seed_1',
      detectedIntent: null,
      createdAt: hoursAgoIso(5.5),
      updatedAt: hoursAgoIso(5.5),
    },
    {
      id: 'msg_2',
      merchantId,
      orderId: 'ord_10485',
      customerId: 'cust_sara',
      direction: MessageDirection.OUTBOUND,
      body: 'تذكير من Sneakers.Tn: مازلنا نستنّاو تأكيد طلبك #AK-10485 (185 ت.د). جاوبنا بكلمة "أكد" باش نخرّجو الشحنة لـ تونس العاصمة، أو "إلغاء" كان بدّلت رايك.',
      templateStep: 2,
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      externalMessageId: 'wamid_seed_2',
      detectedIntent: null,
      createdAt: hoursAgoIso(3.5),
      updatedAt: hoursAgoIso(3.5),
    },
    {
      id: 'msg_3',
      merchantId,
      orderId: 'ord_10487',
      customerId: 'cust_khaled',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام خالد العتيبي، شكراً على طلبك #AK-10487 (ساعة يد رياضية مقاومة للماء). المبلغ الكامل 320 ت.د شامل الشحن إلى صفاقس. أكّد طلبك باش نبعثوهولك اليوم.',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      externalMessageId: 'wamid_seed_3',
      detectedIntent: null,
      createdAt: hoursAgoIso(3.2),
      updatedAt: hoursAgoIso(3.2),
    },
    {
      id: 'msg_4',
      merchantId,
      orderId: 'ord_10489',
      customerId: 'cust_noura',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام نورة السالم، شكراً على طلبك #AK-10489 (حقيبة جلد طبيعي). المبلغ الكامل 95 ت.د شامل الشحن إلى سوسة. أكّد طلبك باش نبعثوهولك اليوم.',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.SENT,
      externalMessageId: 'wamid_seed_4',
      detectedIntent: null,
      createdAt: hoursAgoIso(1.1),
      updatedAt: hoursAgoIso(1.1),
    },
    {
      id: 'msg_5',
      merchantId,
      orderId: 'ord_10490',
      customerId: 'cust_youssef',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام يوسف بن علي، شكراً على طلبك #AK-10490 (قميص قطني صيفي). المبلغ الكامل 112 ت.د شامل الشحن إلى القيروان. أكّد طلبك باش نبعثوهولك.',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_seed_5',
      detectedIntent: null,
      createdAt: hoursAgoIso(6.0),
      updatedAt: hoursAgoIso(6.0),
    },
    {
      id: 'msg_6',
      merchantId,
      orderId: 'ord_10490',
      customerId: 'cust_youssef',
      direction: MessageDirection.INBOUND,
      body: 'مرحبا، عندي استفسار على المقاس كان تنجمو تكلموني قبل ما تبعثو',
      templateStep: null,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_in_6',
      detectedIntent: OrderStatus.NEEDS_CALL,
      createdAt: hoursAgoIso(4.8),
      updatedAt: hoursAgoIso(4.8),
    },
    {
      id: 'msg_7',
      merchantId,
      orderId: 'ord_10491',
      customerId: 'cust_sara',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام سارة محمد، شكراً على طلبك #AK-10491 (حذاء رياضي أبيض). المبلغ 219 ت.د، أكدي طلبك باش نبعثوهولك.',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_seed_7',
      detectedIntent: null,
      createdAt: hoursAgoIso(18),
      updatedAt: hoursAgoIso(18),
    },
    {
      id: 'msg_8',
      merchantId,
      orderId: 'ord_10491',
      customerId: 'cust_sara',
      direction: MessageDirection.INBOUND,
      body: 'ايه أكد الطلب عيشك',
      templateStep: null,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_in_8',
      detectedIntent: OrderStatus.CONFIRMED,
      createdAt: hoursAgoIso(16),
      updatedAt: hoursAgoIso(16),
    },
    {
      id: 'msg_9',
      merchantId,
      orderId: 'ord_10492',
      customerId: 'cust_mariem',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام مريم الحربي، شكراً على طلبك #AK-10492 (عطر نسائي فاخر 100 مل). المبلغ 165 ت.د شامل الشحن إلى بنزرت.',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_seed_9',
      detectedIntent: null,
      createdAt: hoursAgoIso(24),
      updatedAt: hoursAgoIso(24),
    },
    {
      id: 'msg_10',
      merchantId,
      orderId: 'ord_10492',
      customerId: 'cust_mariem',
      direction: MessageDirection.INBOUND,
      body: 'نعم مريقل ابعثوه، شكراً لكم',
      templateStep: null,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_in_10',
      detectedIntent: OrderStatus.CONFIRMED,
      createdAt: hoursAgoIso(22),
      updatedAt: hoursAgoIso(22),
    },
    {
      id: 'msg_11',
      merchantId,
      orderId: 'ord_10494',
      customerId: 'cust_youssef',
      direction: MessageDirection.OUTBOUND,
      body: 'أكدها: سلام يوسف بن علي، شكراً على طلبك #AK-10494 (سماعات بلوتوث). المبلغ 145 ت.د، أكّد طلبك باش نبعثوهولك.',
      templateStep: 1,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_seed_11',
      detectedIntent: null,
      createdAt: hoursAgoIso(30),
      updatedAt: hoursAgoIso(30),
    },
    {
      id: 'msg_12',
      merchantId,
      orderId: 'ord_10494',
      customerId: 'cust_youssef',
      direction: MessageDirection.INBOUND,
      body: 'سامحني بطلت، إلغاء الطلب',
      templateStep: null,
      deliveryStatus: MessageDeliveryStatus.READ,
      externalMessageId: 'wamid_in_12',
      detectedIntent: OrderStatus.CANCELLED,
      createdAt: hoursAgoIso(29),
      updatedAt: hoursAgoIso(29),
    },
  ];

  const reminderJobs: ReminderJob[] = [
    {
      id: 'rem_10485_2',
      merchantId,
      orderId: 'ord_10485',
      customerId: 'cust_sara',
      step: 2,
      scheduledFor: hoursAgoIso(3.5),
      executedAt: hoursAgoIso(3.5),
      status: ReminderJobStatus.SENT,
      note: 'تم إرسال التذكير الثاني بعد ساعتين',
      createdAt: hoursAgoIso(5.5),
      updatedAt: hoursAgoIso(3.5),
    },
    {
      id: 'rem_10485_3',
      merchantId,
      orderId: 'ord_10485',
      customerId: 'cust_sara',
      step: 3,
      scheduledFor: hoursFromNowIso(18.5),
      executedAt: null,
      status: ReminderJobStatus.SCHEDULED,
      note: 'مجدول لليوم التالي (الرسالة الأخيرة)',
      createdAt: hoursAgoIso(5.5),
      updatedAt: hoursAgoIso(5.5),
    },
    {
      id: 'rem_10487_2',
      merchantId,
      orderId: 'ord_10487',
      customerId: 'cust_khaled',
      step: 2,
      scheduledFor: hoursFromNowIso(0.5),
      executedAt: null,
      status: ReminderJobStatus.SCHEDULED,
      note: 'مجدول بعد ساعتين من الطلب',
      createdAt: hoursAgoIso(3.2),
      updatedAt: hoursAgoIso(3.2),
    },
    {
      id: 'rem_10487_3',
      merchantId,
      orderId: 'ord_10487',
      customerId: 'cust_khaled',
      step: 3,
      scheduledFor: hoursFromNowIso(20.8),
      executedAt: null,
      status: ReminderJobStatus.SCHEDULED,
      note: 'مجدول لليوم التالي',
      createdAt: hoursAgoIso(3.2),
      updatedAt: hoursAgoIso(3.2),
    },
    {
      id: 'rem_10491_2',
      merchantId,
      orderId: 'ord_10491',
      customerId: 'cust_sara',
      step: 2,
      scheduledFor: hoursAgoIso(16),
      executedAt: null,
      status: ReminderJobStatus.CANCELLED_ON_REPLY,
      note: 'أُوقف التذكير فوراً بعد رد الزبون',
      createdAt: hoursAgoIso(18),
      updatedAt: hoursAgoIso(16),
    },
  ];

  // Last 7 days report data (Saturday -> Friday) matching Screen 8 order
  const weekDays: Array<{
    dateOffset: number;
    dayLabelAr: string;
    confirmed: number;
    cancelled: number;
    pending: number;
    needsCall: number;
  }> = [
    { dateOffset: 6, dayLabelAr: 'السبت', confirmed: 11, cancelled: 2, pending: 1, needsCall: 0 },
    { dateOffset: 5, dayLabelAr: 'الأحد', confirmed: 13, cancelled: 3, pending: 0, needsCall: 1 },
    { dateOffset: 4, dayLabelAr: 'الاثنين', confirmed: 9, cancelled: 5, pending: 1, needsCall: 1 },
    { dateOffset: 3, dayLabelAr: 'الثلاثاء', confirmed: 14, cancelled: 2, pending: 0, needsCall: 0 },
    { dateOffset: 2, dayLabelAr: 'الأربعاء', confirmed: 12, cancelled: 3, pending: 1, needsCall: 0 },
    { dateOffset: 1, dayLabelAr: 'الخميس', confirmed: 15, cancelled: 2, pending: 0, needsCall: 1 },
    { dateOffset: 0, dayLabelAr: 'الجمعة', confirmed: 10, cancelled: 4, pending: 3, needsCall: 1 },
  ];

  const reportDailies: ReportDaily[] = weekDays.map((d, idx) => {
    const dt = new Date(Date.now() - d.dateOffset * 24 * 60 * 60 * 1000);
    const dateStr = dt.toISOString().slice(0, 10);
    const totalResolved = d.confirmed + d.cancelled;
    const cancelPct = totalResolved > 0 ? (d.cancelled / totalResolved) * 100 : 0;
    return {
      id: `rep_${idx + 1}`,
      merchantId,
      date: dateStr,
      dayLabelAr: d.dayLabelAr,
      confirmedCount: d.confirmed,
      cancelledCount: d.cancelled,
      pendingCount: d.pending,
      needsCallCount: d.needsCall,
      savedAmountTnd: d.cancelled * merchant.returnShippingCostTnd,
      highCancellationAlert: cancelPct >= 28,
      createdAt: dt.toISOString(),
      updatedAt: now,
    };
  });

  const db: AkkedhaDatabase = {
    merchants: [merchant],
    stores: [store],
    users,
    customers,
    orders,
    orderStatusHistories,
    whatsappMessages,
    whatsappTemplates: templates,
    reminderJobs,
    reportDailies,
  };

  recalculateAllCustomers(db);
  return db;
}

let memoryDb: AkkedhaDatabase | null = null;

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): AkkedhaDatabase {
  if (memoryDb) return memoryDb;
  try {
    ensureDir();
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as AkkedhaDatabase;
      recalculateAllCustomers(parsed);
      memoryDb = parsed;
      return memoryDb;
    }
  } catch (err) {
    console.error('Failed to read existing DB file, regenerating seed DB:', err);
  }
  memoryDb = buildSeedDatabase();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: AkkedhaDatabase): void {
  memoryDb = db;
  try {
    ensureDir();
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist DB file:', err);
  }
}

export function resetDbToSeed(): AkkedhaDatabase {
  const seeded = buildSeedDatabase();
  saveDb(seeded);
  return seeded;
}

export function recalculateCustomerStats(db: AkkedhaDatabase, customerId: string): void {
  const customer = db.customers.find((c) => c.id === customerId);
  if (!customer) return;
  const activeOrders = db.orders.filter((o) => o.customerId === customerId && !o.deletedAt);
  const totalOrders = activeOrders.length;
  const confirmedOrders = activeOrders.filter((o) => o.status === OrderStatus.CONFIRMED).length;
  const cancelledOrders = activeOrders.filter((o) => o.status === OrderStatus.CANCELLED).length;
  const pendingOrders = activeOrders.filter(
    (o) => o.status === OrderStatus.PENDING_CONFIRMATION || o.status === OrderStatus.NEEDS_CALL,
  ).length;
  const resolved = confirmedOrders + cancelledOrders;
  const confirmationRate = resolved > 0 ? Math.round((confirmedOrders / resolved) * 100) : 100;
  const cancellationRate = resolved > 0 ? Math.round((cancelledOrders / resolved) * 100) : 0;

  customer.totalOrders = totalOrders;
  customer.confirmedOrders = confirmedOrders;
  customer.cancelledOrders = cancelledOrders;
  customer.pendingOrders = pendingOrders;
  customer.confirmationRate = confirmationRate;
  customer.cancellationRate = cancellationRate;
  customer.isHighCancellationRisk =
    cancelledOrders >= 2 || (resolved >= 1 && cancellationRate >= 40);
  customer.updatedAt = new Date().toISOString();
}

export function recalculateAllCustomers(db: AkkedhaDatabase): void {
  for (const c of db.customers) {
    recalculateCustomerStats(db, c.id);
  }
}

export function buildOrderWithRelations(db: AkkedhaDatabase, order: Order): OrderWithRelations {
  const customer = db.customers.find((c) => c.id === order.customerId)!;
  const history = db.orderStatusHistories
    .filter((h) => h.orderId === order.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const messages = db.whatsappMessages
    .filter((m) => m.orderId === order.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const reminders = db.reminderJobs
    .filter((r) => r.orderId === order.id)
    .sort((a, b) => a.step - b.step);

  return {
    ...order,
    customer,
    history,
    messages,
    reminders,
  };
}

export function getDashboardSummary(db: AkkedhaDatabase, merchantId: string): DashboardSummary {
  const merchant = db.merchants.find((m) => m.id === merchantId) || db.merchants[0];
  const store = db.stores.find((s) => s.merchantId === merchant.id && !s.deletedAt) || db.stores[0];

  const activeOrders = db.orders.filter((o) => o.merchantId === merchant.id && !o.deletedAt);
  const pendingOrders = activeOrders
    .filter((o) => o.status === OrderStatus.PENDING_CONFIRMATION)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt)); // Oldest first!
  const confirmedOrders = activeOrders.filter((o) => o.status === OrderStatus.CONFIRMED);
  const cancelledOrders = activeOrders.filter((o) => o.status === OrderStatus.CANCELLED);
  const needsCallOrders = activeOrders.filter((o) => o.status === OrderStatus.NEEDS_CALL);

  const resolved = confirmedOrders.length + cancelledOrders.length;
  const confirmationRatePercent =
    resolved > 0 ? Math.round((confirmedOrders.length / resolved) * 100) : 0;
  const savedAmountTnd = cancelledOrders.reduce(
    (sum, o) => sum + (o.shippingCostSavedTnd || merchant.returnShippingCostTnd),
    0,
  );

  const threads = getConversationThreads(db, merchant.id);
  const whatsappMode =
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
      ? 'CLOUD_API'
      : 'SANDBOX_SIMULATOR';

  return {
    merchant,
    store,
    kpis: {
      pendingCount: pendingOrders.length,
      confirmedCount: confirmedOrders.length,
      cancelledCount: cancelledOrders.length,
      savedAmountTnd,
      needsCallCount: needsCallOrders.length,
      confirmationRatePercent,
    },
    pendingOrdersOldestFirst: pendingOrders.map((o) => buildOrderWithRelations(db, o)),
    recentConversations: threads.slice(0, 5),
    whatsappMode,
  };
}

export function getConversationThreads(db: AkkedhaDatabase, merchantId: string): ConversationThread[] {
  const activeOrders = db.orders.filter((o) => o.merchantId === merchantId && !o.deletedAt);
  const threads: ConversationThread[] = [];

  for (const order of activeOrders) {
    const customer = db.customers.find((c) => c.id === order.customerId && !c.deletedAt);
    if (!customer) continue;
    const messages = db.whatsappMessages
      .filter((m) => m.orderId === order.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (messages.length === 0) continue;
    const pendingRemindersCount = db.reminderJobs.filter(
      (r) => r.orderId === order.id && r.status === ReminderJobStatus.SCHEDULED,
    ).length;

    threads.push({
      orderId: order.id,
      orderCode: order.orderCode,
      orderStatus: order.status,
      productName: order.productName,
      totalAmountTnd: order.totalAmountTnd,
      confirmationMessagesSent: order.confirmationMessagesSent,
      customerReplied: order.customerReplied,
      customer,
      lastMessage: messages[messages.length - 1] || null,
      messages,
      pendingRemindersCount,
    });
  }

  return threads.sort((a, b) => {
    const aTime = a.lastMessage?.createdAt || '';
    const bTime = b.lastMessage?.createdAt || '';
    return bTime.localeCompare(aTime);
  });
}

export function updateTodayReportDelta(
  db: AkkedhaDatabase,
  merchantId: string,
  fromStatus: OrderStatus | null,
  toStatus: OrderStatus,
  returnShippingCostTnd: number,
): void {
  const todayStr = new Date().toISOString().slice(0, 10);
  const arabicDays = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const dayLabelAr = arabicDays[new Date().getDay()];
  const now = new Date().toISOString();

  let todayReport = db.reportDailies.find(
    (r) => r.merchantId === merchantId && r.date === todayStr,
  );
  if (!todayReport) {
    todayReport = {
      id: generateId('rep'),
      merchantId,
      date: todayStr,
      dayLabelAr,
      confirmedCount: 0,
      cancelledCount: 0,
      pendingCount: 0,
      needsCallCount: 0,
      savedAmountTnd: 0,
      highCancellationAlert: false,
      createdAt: now,
      updatedAt: now,
    };
    db.reportDailies.push(todayReport);
  }

  if (fromStatus === OrderStatus.CONFIRMED && todayReport.confirmedCount > 0) {
    todayReport.confirmedCount -= 1;
  } else if (fromStatus === OrderStatus.CANCELLED && todayReport.cancelledCount > 0) {
    todayReport.cancelledCount -= 1;
    todayReport.savedAmountTnd = Math.max(0, todayReport.savedAmountTnd - returnShippingCostTnd);
  } else if (fromStatus === OrderStatus.PENDING_CONFIRMATION && todayReport.pendingCount > 0) {
    todayReport.pendingCount -= 1;
  } else if (fromStatus === OrderStatus.NEEDS_CALL && todayReport.needsCallCount > 0) {
    todayReport.needsCallCount -= 1;
  }

  if (toStatus === OrderStatus.CONFIRMED) {
    todayReport.confirmedCount += 1;
  } else if (toStatus === OrderStatus.CANCELLED) {
    todayReport.cancelledCount += 1;
    todayReport.savedAmountTnd += returnShippingCostTnd;
  } else if (toStatus === OrderStatus.PENDING_CONFIRMATION) {
    todayReport.pendingCount += 1;
  } else if (toStatus === OrderStatus.NEEDS_CALL) {
    todayReport.needsCallCount += 1;
  }

  const resolved = todayReport.confirmedCount + todayReport.cancelledCount;
  todayReport.highCancellationAlert =
    resolved > 0 && (todayReport.cancelledCount / resolved) * 100 >= 28;
  todayReport.updatedAt = now;
}

export function getReportsSummary(db: AkkedhaDatabase, merchantId: string): ReportsSummary {
  const dailyBreakdown = db.reportDailies
    .filter((r) => r.merchantId === merchantId)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);

  const confirmedThisWeek = dailyBreakdown.reduce((s, d) => s + d.confirmedCount, 0);
  const cancelledThisWeek = dailyBreakdown.reduce((s, d) => s + d.cancelledCount, 0);
  const savedThisWeekTnd = dailyBreakdown.reduce((s, d) => s + d.savedAmountTnd, 0);
  const resolved = confirmedThisWeek + cancelledThisWeek;
  const confirmationRatePercent =
    resolved > 0 ? Math.round((confirmedThisWeek / resolved) * 100) : 0;
  const highCancellationDays = dailyBreakdown.filter((d) => d.highCancellationAlert);

  return {
    confirmedThisWeek,
    cancelledThisWeek,
    savedThisWeekTnd,
    confirmationRatePercent,
    dailyBreakdown,
    highCancellationDays,
  };
}

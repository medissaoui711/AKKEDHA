import {
  MessageDirection,
  OrderStatus,
  ReminderJobStatus,
  type Order,
  type ReminderJob,
  type WhatsAppMessage,
} from '../../shared/types.ts';
import {
  generateId,
  getDb,
  recalculateCustomerStats,
  saveDb,
  type AkkedhaDatabase,
} from '../db/store.ts';
import { dispatchWhatsAppCloudMessage, renderDarijaTemplate } from './whatsapp.service.ts';

export const MAX_CONFIRMATION_MESSAGES = 3;

export function cancelPendingRemindersForOrder(
  db: AkkedhaDatabase,
  orderId: string,
  reasonStatus: ReminderJobStatus.CANCELLED_ON_REPLY | ReminderJobStatus.CANCELLED_ON_STATUS,
  note: string,
): number {
  const now = new Date().toISOString();
  let cancelledCount = 0;
  for (const job of db.reminderJobs) {
    if (job.orderId === orderId && job.status === ReminderJobStatus.SCHEDULED) {
      job.status = reasonStatus;
      job.note = note;
      job.updatedAt = now;
      cancelledCount += 1;
    }
  }
  return cancelledCount;
}

export async function sendConfirmationStepMessage(
  db: AkkedhaDatabase,
  order: Order,
  step: 1 | 2 | 3,
): Promise<{ sent: boolean; message?: WhatsAppMessage; reason?: string }> {
  if (order.customerReplied) {
    return { sent: false, reason: 'الزبون قام بالرد مسبقاً، تم إيقاف التذكير.' };
  }

  if (order.confirmationMessagesSent >= MAX_CONFIRMATION_MESSAGES) {
    return {
      sent: false,
      reason: 'تم الوصول للحد الأقصى (3 رسائل تأكيد لنفس الطلب).',
    };
  }

  if (order.status !== OrderStatus.PENDING_CONFIRMATION) {
    return {
      sent: false,
      reason: 'حالة الطلب لم تعد بانتظار التأكيد.',
    };
  }

  const store = db.stores.find((s) => s.id === order.storeId) || db.stores[0];
  const customer = db.customers.find((c) => c.id === order.customerId);
  if (!customer) {
    return { sent: false, reason: 'بيانات الزبون غير موجودة.' };
  }

  const template = db.whatsappTemplates.find(
    (t) => t.merchantId === order.merchantId && t.step === step,
  );
  const fallbackTemplates: Record<1 | 2 | 3, string> = {
    1: 'أكدها: سلام {{customerName}}، شكراً على طلبك #{{orderCode}} ({{productName}}). المبلغ الكامل {{totalAmount}} ت.د شامل الشحن إلى {{city}}. أكّد طلبك باش نبعثوهولك.',
    2: 'تذكير من {{storeName}}: مازلنا نستنّاو تأكيد طلبك #{{orderCode}} ({{totalAmount}} ت.د). أكتب "أكد" أو "إلغاء".',
    3: 'آخر تذكير لطلبك #{{orderCode}} من {{storeName}} ({{totalAmount}} ت.د). أكتب "أكد" لتأكيد الشحن.',
  };

  const renderedBody = renderDarijaTemplate(template?.bodyDarija || fallbackTemplates[step], {
    customerName: customer.name,
    orderCode: order.orderCode,
    productName: order.productName,
    totalAmount: String(order.totalAmountTnd),
    city: order.city,
    storeName: store.name,
  });

  const dispatchResult = await dispatchWhatsAppCloudMessage({
    toPhone: customer.phone,
    body: renderedBody,
    store,
  });

  const now = new Date().toISOString();
  const message: WhatsAppMessage = {
    id: generateId('msg'),
    merchantId: order.merchantId,
    orderId: order.id,
    customerId: customer.id,
    direction: MessageDirection.OUTBOUND,
    body: renderedBody,
    templateStep: step,
    deliveryStatus: dispatchResult.deliveryStatus,
    externalMessageId: dispatchResult.externalMessageId,
    detectedIntent: null,
    createdAt: now,
    updatedAt: now,
  };

  db.whatsappMessages.push(message);
  order.confirmationMessagesSent += 1;
  order.updatedAt = now;

  db.orderStatusHistories.push({
    id: generateId('hist'),
    orderId: order.id,
    fromStatus: order.status,
    toStatus: order.status,
    reason: `تم إرسال رسالة التأكيد رقم ${step} من 3 عبر واتساب`,
    actorType: 'SYSTEM',
    actorName: 'محرك التذكير التلقائي',
    createdAt: now,
    updatedAt: now,
  });

  console.info(JSON.stringify({
    event: 'whatsapp.confirmation.dispatch',
    orderId: order.id,
    step,
    mode: dispatchResult.mode,
    deliveryStatus: dispatchResult.deliveryStatus,
    externalMessageId: dispatchResult.externalMessageId,
    timestamp: now,
  }));

  return { sent: true, message };
}

export async function initializeOrderConfirmationWorkflow(
  db: AkkedhaDatabase,
  order: Order,
): Promise<void> {
  const store = db.stores.find((s) => s.id === order.storeId) || db.stores[0];

  // Step 1: Immediate confirmation WhatsApp message
  await sendConfirmationStepMessage(db, order, 1);

  const nowMs = Date.now();
  const rem2Date = new Date(nowMs + store.reminder2DelayMinutes * 60 * 1000).toISOString();
  const rem3Date = new Date(nowMs + store.reminder3DelayMinutes * 60 * 1000).toISOString();
  const nowIso = new Date(nowMs).toISOString();

  const job2: ReminderJob = {
    id: generateId('rem'),
    merchantId: order.merchantId,
    orderId: order.id,
    customerId: order.customerId,
    step: 2,
    scheduledFor: rem2Date,
    executedAt: null,
    status: ReminderJobStatus.SCHEDULED,
    note: `تذكير تلقائي بعد ${store.reminder2DelayMinutes} دقيقة في حال عدم الرد`,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const job3: ReminderJob = {
    id: generateId('rem'),
    merchantId: order.merchantId,
    orderId: order.id,
    customerId: order.customerId,
    step: 3,
    scheduledFor: rem3Date,
    executedAt: null,
    status: ReminderJobStatus.SCHEDULED,
    note: 'التذكير النهائي في اليوم التالي ثم التوقف',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.reminderJobs.push(job2, job3);
  recalculateCustomerStats(db, order.customerId);
}

export async function processDueReminderJobs(): Promise<number> {
  const db = getDb();
  const nowIso = new Date().toISOString();
  let processed = 0;
  let dirty = false;

  for (const job of db.reminderJobs) {
    if (job.status !== ReminderJobStatus.SCHEDULED) continue;
    if (job.scheduledFor > nowIso) continue;

    const order = db.orders.find((o) => o.id === job.orderId && !o.deletedAt);
    if (!order) {
      job.status = ReminderJobStatus.CANCELLED_ON_STATUS;
      job.updatedAt = nowIso;
      dirty = true;
      continue;
    }

    if (order.customerReplied) {
      job.status = ReminderJobStatus.CANCELLED_ON_REPLY;
      job.note = 'تم الإيقاف تلقائياً بعد رد الزبون';
      job.updatedAt = nowIso;
      dirty = true;
      continue;
    }

    if (order.confirmationMessagesSent >= MAX_CONFIRMATION_MESSAGES) {
      job.status = ReminderJobStatus.SKIPPED_MAX_REACHED;
      job.note = 'تم بلوغ الحد الأقصى (3 رسائل تأكيد)';
      job.updatedAt = nowIso;
      dirty = true;
      continue;
    }

    if (order.status !== OrderStatus.PENDING_CONFIRMATION) {
      job.status = ReminderJobStatus.CANCELLED_ON_STATUS;
      job.note = 'تغيرت حالة الطلب قبل موعد التذكير';
      job.updatedAt = nowIso;
      dirty = true;
      continue;
    }

    const res = await sendConfirmationStepMessage(db, order, job.step);
    if (res.sent) {
      job.status = ReminderJobStatus.SENT;
      job.executedAt = nowIso;
      job.updatedAt = nowIso;
      processed += 1;
    } else {
      job.status = ReminderJobStatus.SKIPPED_MAX_REACHED;
      job.note = res.reason || 'تم التخطي';
      job.updatedAt = nowIso;
    }
    dirty = true;

    console.info(JSON.stringify({
      event: 'whatsapp.reminder.job',
      orderId: order.id,
      reminderJobId: job.id,
      step: job.step,
      status: job.status,
      timestamp: nowIso,
    }));
  }

  // Persist all job transitions, including cancellations/skips when no message was sent.
  if (dirty) {
    saveDb(db);
  }
  return processed;
}

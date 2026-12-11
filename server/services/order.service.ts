import {
  MessageDeliveryStatus,
  MessageDirection,
  OrderStatus,
  ReminderJobStatus,
  StorePlatform,
  type Customer,
  type Order,
  type OrderWithRelations,
  type WhatsAppMessage,
} from '../../shared/types.ts';
import {
  buildOrderWithRelations,
  generateId,
  getDb,
  normalizePhone,
  recalculateCustomerStats,
  saveDb,
  updateTodayReportDelta,
} from '../db/store.ts';
import {
  cancelPendingRemindersForOrder,
  initializeOrderConfirmationWorkflow,
  sendConfirmationStepMessage,
} from './reminder.service.ts';
import { dispatchWhatsAppCloudMessage, parseCustomerReplyIntent } from './whatsapp.service.ts';

export async function createOrderAndStartConfirmation(params: {
  merchantId: string;
  customerName: string;
  phone: string;
  productName: string;
  totalAmountTnd: number;
  city: string;
  address: string;
  merchantNotes: string;
  source: StorePlatform;
  actorName: string;
  actorType: 'SYSTEM' | 'MERCHANT_USER';
}): Promise<OrderWithRelations> {
  const db = getDb();
  const store = db.stores.find((s) => s.merchantId === params.merchantId && !s.deletedAt) || db.stores[0];
  const normalizedPhone = normalizePhone(params.phone);
  const now = new Date().toISOString();

  let customer: Customer | undefined = db.customers.find(
    (c) => c.merchantId === params.merchantId && c.phone === normalizedPhone && !c.deletedAt,
  );

  if (!customer) {
    customer = {
      id: generateId('cust'),
      merchantId: params.merchantId,
      name: params.customerName,
      phone: normalizedPhone,
      city: params.city,
      address: params.address,
      totalOrders: 0,
      confirmedOrders: 0,
      cancelledOrders: 0,
      pendingOrders: 0,
      confirmationRate: 100,
      cancellationRate: 0,
      isHighCancellationRisk: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.customers.push(customer);
  } else {
    customer.name = params.customerName;
    customer.city = params.city;
    customer.address = params.address;
    customer.updatedAt = now;
  }

  const nextNum = 10485 + db.orders.length + 1;
  const orderCode = `AK-${nextNum}`;

  const order: Order = {
    id: generateId('ord'),
    merchantId: params.merchantId,
    storeId: store.id,
    customerId: customer.id,
    orderCode,
    productName: params.productName,
    totalAmountTnd: params.totalAmountTnd,
    shippingCostSavedTnd: 0,
    city: params.city,
    address: params.address,
    merchantNotes: params.merchantNotes,
    source: params.source,
    status: OrderStatus.PENDING_CONFIRMATION,
    confirmationMessagesSent: 0,
    customerReplied: false,
    confirmedAt: null,
    cancelledAt: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  db.orders.push(order);

  db.orderStatusHistories.push({
    id: generateId('hist'),
    orderId: order.id,
    fromStatus: null,
    toStatus: OrderStatus.PENDING_CONFIRMATION,
    reason:
      params.source === StorePlatform.MANUAL
        ? 'تمت إضافة الطلب يدوياً ودخل قائمة بانتظار التأكيد'
        : `تم استقبال الطلب من المتجر (${params.source})`,
    actorType: params.actorType,
    actorName: params.actorName,
    createdAt: now,
    updatedAt: now,
  });

  updateTodayReportDelta(db, params.merchantId, null, OrderStatus.PENDING_CONFIRMATION, 0);
  await initializeOrderConfirmationWorkflow(db, order);
  recalculateCustomerStats(db, customer.id);
  saveDb(db);

  return buildOrderWithRelations(db, order);
}

export function changeOrderStatus(params: {
  merchantId: string;
  orderId: string;
  newStatus: OrderStatus;
  reason: string;
  actorType: 'SYSTEM' | 'CUSTOMER_WHATSAPP' | 'MERCHANT_USER';
  actorName: string;
}): OrderWithRelations | null {
  const db = getDb();
  const merchant = db.merchants.find((m) => m.id === params.merchantId) || db.merchants[0];
  const order = db.orders.find(
    (o) => o.id === params.orderId && o.merchantId === params.merchantId && !o.deletedAt,
  );
  if (!order) return null;

  const previousStatus = order.status;
  const now = new Date().toISOString();

  order.status = params.newStatus;
  order.updatedAt = now;

  if (params.newStatus === OrderStatus.CONFIRMED) {
    order.confirmedAt = now;
    order.cancelledAt = null;
    order.shippingCostSavedTnd = 0;
  } else if (params.newStatus === OrderStatus.CANCELLED) {
    order.cancelledAt = now;
    order.confirmedAt = null;
    order.shippingCostSavedTnd = merchant.returnShippingCostTnd;
  }

  if (previousStatus !== params.newStatus) {
    db.orderStatusHistories.push({
      id: generateId('hist'),
      orderId: order.id,
      fromStatus: previousStatus,
      toStatus: params.newStatus,
      reason: params.reason,
      actorType: params.actorType,
      actorName: params.actorName,
      createdAt: now,
      updatedAt: now,
    });

    updateTodayReportDelta(
      db,
      params.merchantId,
      previousStatus,
      params.newStatus,
      merchant.returnShippingCostTnd,
    );
  }

  if (params.newStatus !== OrderStatus.PENDING_CONFIRMATION) {
    cancelPendingRemindersForOrder(
      db,
      order.id,
      params.actorType === 'CUSTOMER_WHATSAPP'
        ? ReminderJobStatus.CANCELLED_ON_REPLY
        : ReminderJobStatus.CANCELLED_ON_STATUS,
      params.actorType === 'CUSTOMER_WHATSAPP'
        ? 'تم إيقاف التذكير فوراً بعد رد الزبون'
        : 'تم إيقاف التذكير بعد تحديث حالة الطلب من التاجر',
    );
  }

  recalculateCustomerStats(db, order.customerId);
  saveDb(db);
  return buildOrderWithRelations(db, order);
}

export async function handleInboundCustomerMessage(params: {
  merchantId?: string;
  orderId?: string;
  fromPhone?: string;
  body: string;
  externalMessageId?: string;
}): Promise<{
  order: OrderWithRelations;
  message: WhatsAppMessage;
  detectedIntent: OrderStatus | null;
} | null> {
  const db = getDb();
  const now = new Date().toISOString();

  let order: Order | undefined;
  if (params.orderId) {
    order = db.orders.find((o) => o.id === params.orderId && !o.deletedAt);
  } else if (params.fromPhone) {
    const normalized = normalizePhone(params.fromPhone);
    const customer = db.customers.find((c) => c.phone === normalized && !c.deletedAt);
    if (customer) {
      // Find latest non-deleted order for this customer (prioritize pending)
      const customerOrders = db.orders
        .filter((o) => o.customerId === customer.id && !o.deletedAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      order =
        customerOrders.find((o) => o.status === OrderStatus.PENDING_CONFIRMATION) ||
        customerOrders[0];
    }
  }

  if (!order) return null;
  const customer = db.customers.find((c) => c.id === order!.customerId);
  if (!customer) return null;

  const detectedIntent = parseCustomerReplyIntent(params.body);

  const inboundMsg: WhatsAppMessage = {
    id: generateId('msg'),
    merchantId: order.merchantId,
    orderId: order.id,
    customerId: customer.id,
    direction: MessageDirection.INBOUND,
    body: params.body,
    templateStep: null,
    deliveryStatus: MessageDeliveryStatus.READ,
    externalMessageId: params.externalMessageId || `wamid_in_${Date.now()}`,
    detectedIntent,
    createdAt: now,
    updatedAt: now,
  };

  db.whatsappMessages.push(inboundMsg);
  order.customerReplied = true;
  order.updatedAt = now;

  // CRITICAL BUSINESS RULE: Any reply from customer stops reminder series immediately!
  cancelPendingRemindersForOrder(
    db,
    order.id,
    ReminderJobStatus.CANCELLED_ON_REPLY,
    'توقفت سلسلة التذكير فوراً بسبب رد الزبون على واتساب',
  );

  if (detectedIntent && detectedIntent !== order.status) {
    const intentLabels: Record<OrderStatus, string> = {
      [OrderStatus.CONFIRMED]: 'أكد الزبون الطلب تلقائياً عبر رد واتساب',
      [OrderStatus.CANCELLED]: 'ألغى الزبون الطلب تلقائياً عبر رد واتساب قبل الشحن',
      [OrderStatus.NEEDS_CALL]: 'طلب الزبون مكالمة أو استفسار عبر واتساب',
      [OrderStatus.PENDING_CONFIRMATION]: 'رد الزبون بانتظار المراجعة',
    };
    changeOrderStatus({
      merchantId: order.merchantId,
      orderId: order.id,
      newStatus: detectedIntent,
      reason: intentLabels[detectedIntent],
      actorType: 'CUSTOMER_WHATSAPP',
      actorName: customer.name,
    });
  } else {
    db.orderStatusHistories.push({
      id: generateId('hist'),
      orderId: order.id,
      fromStatus: order.status,
      toStatus: order.status,
      reason: 'رد الزبون عبر واتساب — تم إيقاف التذكير التلقائي فوراً',
      actorType: 'CUSTOMER_WHATSAPP',
      actorName: customer.name,
      createdAt: now,
      updatedAt: now,
    });
    saveDb(db);
  }

  const updatedOrder = db.orders.find((o) => o.id === order!.id)!;
  return {
    order: buildOrderWithRelations(db, updatedOrder),
    message: inboundMsg,
    detectedIntent,
  };
}

export async function sendMerchantChatMessage(params: {
  merchantId: string;
  orderId: string;
  body: string;
  actorName: string;
}): Promise<{ order: OrderWithRelations; message: WhatsAppMessage } | null> {
  const db = getDb();
  const order = db.orders.find(
    (o) => o.id === params.orderId && o.merchantId === params.merchantId && !o.deletedAt,
  );
  if (!order) return null;
  const customer = db.customers.find((c) => c.id === order.customerId);
  const store = db.stores.find((s) => s.id === order.storeId) || db.stores[0];
  if (!customer) return null;

  const result = await dispatchWhatsAppCloudMessage({
    toPhone: customer.phone,
    body: params.body,
    store,
  });

  const now = new Date().toISOString();
  const msg: WhatsAppMessage = {
    id: generateId('msg'),
    merchantId: order.merchantId,
    orderId: order.id,
    customerId: customer.id,
    direction: MessageDirection.OUTBOUND,
    body: params.body,
    templateStep: null,
    deliveryStatus: result.deliveryStatus,
    externalMessageId: result.externalMessageId,
    detectedIntent: null,
    createdAt: now,
    updatedAt: now,
  };

  db.whatsappMessages.push(msg);
  order.updatedAt = now;
  saveDb(db);

  return {
    order: buildOrderWithRelations(db, order),
    message: msg,
  };
}

export async function triggerNextOrderReminder(params: {
  merchantId: string;
  orderId: string;
}): Promise<{ ok: boolean; reason?: string; order?: OrderWithRelations }> {
  const db = getDb();
  const order = db.orders.find(
    (o) => o.id === params.orderId && o.merchantId === params.merchantId && !o.deletedAt,
  );
  if (!order) {
    return { ok: false, reason: 'الطلب غير موجود' };
  }

  const nextStep = (order.confirmationMessagesSent + 1) as 1 | 2 | 3;
  if (nextStep > 3) {
    return {
      ok: false,
      reason: 'لا يمكن إرسال أكثر من 3 رسائل تأكيد لنفس الطلب',
    };
  }

  const res = await sendConfirmationStepMessage(db, order, nextStep);
  if (!res.sent) {
    return { ok: false, reason: res.reason };
  }

  const matchingJob = db.reminderJobs.find(
    (r) => r.orderId === order.id && r.step === nextStep && r.status === ReminderJobStatus.SCHEDULED,
  );
  if (matchingJob) {
    matchingJob.status = ReminderJobStatus.SENT;
    matchingJob.executedAt = new Date().toISOString();
    matchingJob.note = 'تم الإرسال من لوحة التحكم';
    matchingJob.updatedAt = matchingJob.executedAt;
  }

  saveDb(db);
  return {
    ok: true,
    order: buildOrderWithRelations(db, order),
  };
}

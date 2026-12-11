import { beforeEach, describe, expect, it } from 'vitest';
import { OrderStatus, ReminderJobStatus, StorePlatform } from '../shared/types.ts';
import { getDb, resetDbToSeed } from '../server/db/store.ts';
import {
  changeOrderStatus,
  createOrderAndStartConfirmation,
  handleInboundCustomerMessage,
  triggerNextOrderReminder,
} from '../server/services/order.service.ts';
import { parseCustomerReplyIntent } from '../server/services/whatsapp.service.ts';

describe('AKKEDHA Core WhatsApp & COD Confirmation Logic', () => {
  beforeEach(() => {
    resetDbToSeed();
  });

  it('sends Message #1 immediately on new order and schedules reminders 2 & 3', async () => {
    const order = await createOrderAndStartConfirmation({
      merchantId: 'merch_akkedha_tn',
      customerName: 'أمين التونسي',
      phone: '+21622334455',
      productName: 'حذاء رياضي',
      totalAmountTnd: 150,
      city: 'تونس العاصمة',
      address: 'المنزه 6، تونس',
      merchantNotes: '',
      source: StorePlatform.MANUAL,
      actorName: 'محمد الأحمد',
      actorType: 'MERCHANT_USER',
    });

    expect(order.status).toBe(OrderStatus.PENDING_CONFIRMATION);
    expect(order.confirmationMessagesSent).toBe(1);
    expect(order.messages.length).toBe(1);
    expect(order.messages[0].body).toContain('AK-');
    expect(order.reminders.length).toBe(2);
    expect(order.reminders.every((r) => r.status === ReminderJobStatus.SCHEDULED)).toBe(true);
  });

  it('enforces strict maximum of 3 confirmation messages per order', async () => {
    const created = await createOrderAndStartConfirmation({
      merchantId: 'merch_akkedha_tn',
      customerName: 'ليلى بن عمار',
      phone: '+21699112233',
      productName: 'حقيبة يد',
      totalAmountTnd: 120,
      city: 'سوسة',
      address: 'سهلول، سوسة',
      merchantNotes: '',
      source: StorePlatform.MANUAL,
      actorName: 'محمد الأحمد',
      actorType: 'MERCHANT_USER',
    });

    const r2 = await triggerNextOrderReminder({ merchantId: 'merch_akkedha_tn', orderId: created.id });
    expect(r2.ok).toBe(true);
    expect(r2.order?.confirmationMessagesSent).toBe(2);

    const r3 = await triggerNextOrderReminder({ merchantId: 'merch_akkedha_tn', orderId: created.id });
    expect(r3.ok).toBe(true);
    expect(r3.order?.confirmationMessagesSent).toBe(3);

    const r4 = await triggerNextOrderReminder({ merchantId: 'merch_akkedha_tn', orderId: created.id });
    expect(r4.ok).toBe(false);
    expect(r4.reason).toContain('3');
  });

  it('stops all pending reminders immediately when customer replies and updates order status', async () => {
    const created = await createOrderAndStartConfirmation({
      merchantId: 'merch_akkedha_tn',
      customerName: 'ياسين بن سالم',
      phone: '+21655443322',
      productName: 'ساعة ذكية',
      totalAmountTnd: 260,
      city: 'صفاقس',
      address: 'طريق تنيور، صفاقس',
      merchantNotes: '',
      source: StorePlatform.SHOPIFY,
      actorName: 'النظام',
      actorType: 'SYSTEM',
    });

    const inbound = await handleInboundCustomerMessage({
      merchantId: 'merch_akkedha_tn',
      orderId: created.id,
      body: 'ايه أكد الطلب عيشك',
    });

    expect(inbound).not.toBeNull();
    expect(inbound?.detectedIntent).toBe(OrderStatus.CONFIRMED);
    expect(inbound?.order.status).toBe(OrderStatus.CONFIRMED);
    expect(inbound?.order.customerReplied).toBe(true);
    expect(
      inbound?.order.reminders.every((r) => r.status === ReminderJobStatus.CANCELLED_ON_REPLY),
    ).toBe(true);
  });

  it('parses Tunisian Darija confirm, cancel, and needs-call replies accurately', () => {
    expect(parseCustomerReplyIntent('ايه أكد الطلب')).toBe(OrderStatus.CONFIRMED);
    expect(parseCustomerReplyIntent('confirmi svp')).toBe(OrderStatus.CONFIRMED);
    expect(parseCustomerReplyIntent('سامحني بطلت إلغاء')).toBe(OrderStatus.CANCELLED);
    expect(parseCustomerReplyIntent('annuli la commande')).toBe(OrderStatus.CANCELLED);
    expect(parseCustomerReplyIntent('عندي استفسار كلموني')).toBe(OrderStatus.NEEDS_CALL);
  });

  it('tracks saved return shipping cost when an order is cancelled before shipping', async () => {
    const created = await createOrderAndStartConfirmation({
      merchantId: 'merch_akkedha_tn',
      customerName: 'نزار الماجري',
      phone: '+21628776655',
      productName: 'قميص',
      totalAmountTnd: 90,
      city: 'نابل',
      address: 'الحمامات، نابل',
      merchantNotes: '',
      source: StorePlatform.MANUAL,
      actorName: 'محمد الأحمد',
      actorType: 'MERCHANT_USER',
    });

    const cancelled = changeOrderStatus({
      merchantId: 'merch_akkedha_tn',
      orderId: created.id,
      newStatus: OrderStatus.CANCELLED,
      reason: 'ألغى الزبون قبل الشحن',
      actorType: 'MERCHANT_USER',
      actorName: 'محمد الأحمد',
    });

    expect(cancelled?.status).toBe(OrderStatus.CANCELLED);
    expect(cancelled?.shippingCostSavedTnd).toBe(12);
    const db = getDb();
    expect(db.orders.some((o) => o.id === created.id && !o.deletedAt)).toBe(true);
  });
});

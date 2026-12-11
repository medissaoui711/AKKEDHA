import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import {
  OrderStatus,
  ROLE_PERMISSIONS,
  StorePlatform,
  UserRole,
  type User,
} from '../../shared/types.ts';
import {
  createOrderSchema,
  createTeamMemberSchema,
  loginSchema,
  refreshTokenSchema,
  saveTemplateSchema,
  sendMessageSchema,
  simulateCustomerReplySchema,
  storeWebhookPayloadSchema,
  testTemplateSchema,
  updateOrderNotesSchema,
  updateOrderStatusSchema,
  updateStoreSettingsSchema,
  updateTeamMemberSchema,
  uploadLogoSchema,
} from '../../shared/validation.ts';
import {
  buildOrderWithRelations,
  generateId,
  getConversationThreads,
  getDashboardSummary,
  getDb,
  getReportsSummary,
  recalculateCustomerStats,
  resetDbToSeed,
  saveDb,
} from '../db/store.ts';
import { openApiSpec } from '../openapi.ts';
import {
  hashPassword,
  issueTokens,
  requireAuth,
  requirePermission,
  verifyPassword,
  verifyToken,
  type AuthenticatedRequest,
} from '../services/auth.service.ts';
import {
  changeOrderStatus,
  createOrderAndStartConfirmation,
  handleInboundCustomerMessage,
  sendMerchantChatMessage,
  triggerNextOrderReminder,
} from '../services/order.service.ts';
import { dispatchWhatsAppCloudMessage, renderDarijaTemplate } from '../services/whatsapp.service.ts';

export const apiRouter = express.Router();

function sanitizeUser(u: User & { passwordHash?: string; passwordSalt?: string }): User {
  const { passwordHash: _h, passwordSalt: _s, ...clean } = u;
  return clean;
}

// Health & OpenAPI Docs
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'akkedha-api', timestamp: new Date().toISOString() });
});

apiRouter.get('/openapi.json', (_req: Request, res: Response) => {
  res.json(openApiSpec);
});

// ==========================================
// AUTHENTICATION & RBAC
// ==========================================
apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات الدخول غير صالحة' });
    return;
  }

  const db = getDb();
  const userRecord = db.users.find(
    (u) =>
      u.email.toLowerCase() === parsed.data.email.toLowerCase() &&
      u.active &&
      !u.deletedAt,
  );
  if (!userRecord || !verifyPassword(parsed.data.password, userRecord.passwordHash, userRecord.passwordSalt)) {
    res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    return;
  }

  const merchant = db.merchants.find((m) => m.id === userRecord.merchantId) || db.merchants[0];
  const cleanUser = sanitizeUser(userRecord);
  const tokens = issueTokens(cleanUser);

  res.json({
    ...tokens,
    user: cleanUser,
    merchant,
    permissions: ROLE_PERMISSIONS[cleanUser.role],
  });
});

// Quick Demo Login for one-click evaluation across RBAC roles
apiRouter.post('/auth/demo-login', (req: Request, res: Response) => {
  const requestedRole = (req.body?.role as UserRole) || UserRole.OWNER;
  const db = getDb();
  const userRecord =
    db.users.find((u) => u.role === requestedRole && u.active && !u.deletedAt) || db.users[0];
  const merchant = db.merchants.find((m) => m.id === userRecord.merchantId) || db.merchants[0];
  const cleanUser = sanitizeUser(userRecord);
  const tokens = issueTokens(cleanUser);

  res.json({
    ...tokens,
    user: cleanUser,
    merchant,
    permissions: ROLE_PERMISSIONS[cleanUser.role],
  });
});

apiRouter.post('/auth/refresh', (req: Request, res: Response) => {
  const parsed = refreshTokenSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'رمز التحديث مفقود' });
    return;
  }
  const payload = verifyToken(parsed.data.refreshToken, true);
  if (!payload) {
    res.status(401).json({ error: 'انتهت صلاحية رمز التحديث' });
    return;
  }
  const db = getDb();
  const userRecord = db.users.find((u) => u.id === payload.sub && u.active && !u.deletedAt);
  if (!userRecord) {
    res.status(401).json({ error: 'المستخدم غير موجود أو معطل' });
    return;
  }
  const cleanUser = sanitizeUser(userRecord);
  const tokens = issueTokens(cleanUser);
  res.json({ ...tokens, user: cleanUser, permissions: ROLE_PERMISSIONS[cleanUser.role] });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userRecord = db.users.find((u) => u.id === req.auth!.sub && !u.deletedAt);
  if (!userRecord) {
    res.status(404).json({ error: 'المستخدم غير موجود' });
    return;
  }
  const merchant = db.merchants.find((m) => m.id === userRecord.merchantId) || db.merchants[0];
  const cleanUser = sanitizeUser(userRecord);
  res.json({
    user: cleanUser,
    merchant,
    permissions: ROLE_PERMISSIONS[cleanUser.role],
  });
});

// ==========================================
// SCREEN 1: DASHBOARD
// ==========================================
apiRouter.get('/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const summary = getDashboardSummary(db, req.auth!.merchantId);
  res.json(summary);
});

// ==========================================
// SCREEN 2, 3, 6: ORDERS
// ==========================================
apiRouter.get('/orders', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'ALL';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const sortOrder = req.query.sort === 'newest' ? 'newest' : 'oldest';

  let list = db.orders.filter((o) => o.merchantId === req.auth!.merchantId && !o.deletedAt);

  if (statusFilter !== 'ALL' && Object.values(OrderStatus).includes(statusFilter as OrderStatus)) {
    list = list.filter((o) => o.status === statusFilter);
  }

  let enriched = list.map((o) => buildOrderWithRelations(db, o));

  if (search) {
    enriched = enriched.filter(
      (o) =>
        o.orderCode.toLowerCase().includes(search) ||
        o.customer.name.toLowerCase().includes(search) ||
        o.customer.phone.toLowerCase().includes(search) ||
        o.city.toLowerCase().includes(search) ||
        o.productName.toLowerCase().includes(search),
    );
  }

  // Default rule from Screen 2: Oldest first because oldest is closest to cancellation
  enriched.sort((a, b) =>
    sortOrder === 'oldest'
      ? a.createdAt.localeCompare(b.createdAt)
      : b.createdAt.localeCompare(a.createdAt),
  );

  res.json({ orders: enriched });
});

apiRouter.post(
  '/orders',
  requireAuth,
  requirePermission('canAddOrders'),
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات الطلب غير مكتملة' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    const created = await createOrderAndStartConfirmation({
      merchantId: req.auth!.merchantId,
      customerName: parsed.data.customerName,
      phone: parsed.data.phone,
      productName: parsed.data.productName,
      totalAmountTnd: parsed.data.totalAmountTnd,
      city: parsed.data.city,
      address: parsed.data.address,
      merchantNotes: parsed.data.merchantNotes || '',
      source: parsed.data.source || StorePlatform.MANUAL,
      actorName: user?.name || 'التاجر',
      actorType: 'MERCHANT_USER',
    });

    res.status(201).json({ order: created });
  },
);

apiRouter.get('/orders/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const order = db.orders.find(
    (o) => o.id === req.params.id && o.merchantId === req.auth!.merchantId && !o.deletedAt,
  );
  if (!order) {
    res.status(404).json({ error: 'الطلب غير موجود' });
    return;
  }
  res.json({ order: buildOrderWithRelations(db, order) });
});

apiRouter.patch(
  '/orders/:id/status',
  requireAuth,
  requirePermission('canConfirmOrCancelOrders'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'الحالة المطلوبة غير صالحة' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);

    const statusReasons: Record<OrderStatus, string> = {
      [OrderStatus.CONFIRMED]: 'تم تأكيد الطلب يدوياً من لوحة التحكم',
      [OrderStatus.CANCELLED]: 'تم إلغاء الطلب قبل الشحن من لوحة التحكم',
      [OrderStatus.NEEDS_CALL]: 'تم تحويل الطلب إلى قائمة يحتاج مكالمة هاتفية',
      [OrderStatus.PENDING_CONFIRMATION]: 'إعادة الطلب إلى بانتظار التأكيد',
    };

    const updated = changeOrderStatus({
      merchantId: req.auth!.merchantId,
      orderId: req.params.id,
      newStatus: parsed.data.status,
      reason: parsed.data.reason || statusReasons[parsed.data.status],
      actorType: 'MERCHANT_USER',
      actorName: user?.name || 'التاجر',
    });

    if (!updated) {
      res.status(404).json({ error: 'الطلب غير موجود' });
      return;
    }

    res.json({ order: updated });
  },
);

apiRouter.patch(
  '/orders/:id/notes',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = updateOrderNotesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ملاحظات غير صالحة' });
      return;
    }
    const db = getDb();
    const order = db.orders.find(
      (o) => o.id === req.params.id && o.merchantId === req.auth!.merchantId && !o.deletedAt,
    );
    if (!order) {
      res.status(404).json({ error: 'الطلب غير موجود' });
      return;
    }
    order.merchantNotes = parsed.data.merchantNotes;
    order.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ order: buildOrderWithRelations(db, order) });
  },
);

apiRouter.post(
  '/orders/:id/trigger-reminder',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await triggerNextOrderReminder({
      merchantId: req.auth!.merchantId,
      orderId: req.params.id,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.reason });
      return;
    }
    res.json({ order: result.order });
  },
);

apiRouter.delete(
  '/orders/:id',
  requireAuth,
  requirePermission('canSoftDeleteCustomer'),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const order = db.orders.find(
      (o) => o.id === req.params.id && o.merchantId === req.auth!.merchantId && !o.deletedAt,
    );
    if (!order) {
      res.status(404).json({ error: 'الطلب غير موجود' });
      return;
    }
    const now = new Date().toISOString();
    order.deletedAt = now;
    order.updatedAt = now;
    recalculateCustomerStats(db, order.customerId);
    saveDb(db);
    res.json({ ok: true });
  },
);

// ==========================================
// SCREEN 4: WHATSAPP CONVERSATIONS
// ==========================================
apiRouter.get('/conversations', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const threads = getConversationThreads(db, req.auth!.merchantId);
  res.json({ conversations: threads });
});

apiRouter.post(
  '/conversations/:orderId/messages',
  requireAuth,
  requirePermission('canChatWhatsApp'),
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'الرسالة غير صالحة' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    const result = await sendMerchantChatMessage({
      merchantId: req.auth!.merchantId,
      orderId: req.params.orderId,
      body: parsed.data.body,
      actorName: user?.name || 'التاجر',
    });
    if (!result) {
      res.status(404).json({ error: 'المحادثة غير موجودة' });
      return;
    }
    res.status(201).json(result);
  },
);

apiRouter.post(
  '/conversations/:orderId/simulate-reply',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = simulateCustomerReplySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'نص الرد غير صالح' });
      return;
    }
    const result = await handleInboundCustomerMessage({
      merchantId: req.auth!.merchantId,
      orderId: req.params.orderId,
      body: parsed.data.body,
    });
    if (!result) {
      res.status(404).json({ error: 'الطلب غير موجود' });
      return;
    }
    res.status(201).json(result);
  },
);

// ==========================================
// SCREEN 5: CUSTOMERS
// ==========================================
apiRouter.get('/customers', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const customers = db.customers
    .filter((c) => c.merchantId === req.auth!.merchantId && !c.deletedAt)
    .map((c) => {
      const orders = db.orders
        .filter((o) => o.customerId === c.id && !o.deletedAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return { ...c, orders };
    });

  res.json({ customers });
});

apiRouter.delete(
  '/customers/:id',
  requireAuth,
  requirePermission('canSoftDeleteCustomer'),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find(
      (c) => c.id === req.params.id && c.merchantId === req.auth!.merchantId && !c.deletedAt,
    );
    if (!customer) {
      res.status(404).json({ error: 'العميل غير موجود' });
      return;
    }
    const now = new Date().toISOString();
    customer.deletedAt = now;
    customer.updatedAt = now;
    saveDb(db);
    res.json({ ok: true });
  },
);

// ==========================================
// SCREEN 7: SETTINGS, TEMPLATES, WEBHOOKS & TEAM
// ==========================================
apiRouter.get('/settings', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const merchant = db.merchants.find((m) => m.id === req.auth!.merchantId) || db.merchants[0];
  const store = db.stores.find((s) => s.merchantId === merchant.id && !s.deletedAt) || db.stores[0];
  const templates = db.whatsappTemplates
    .filter((t) => t.merchantId === merchant.id)
    .sort((a, b) => a.step - b.step);
  const team = db.users
    .filter((u) => u.merchantId === merchant.id && !u.deletedAt)
    .map((u) => sanitizeUser(u));

  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
  );

  res.json({
    merchant,
    store,
    templates,
    team,
    whatsappConfigured,
    whatsappVerifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
  });
});

apiRouter.patch(
  '/settings',
  requireAuth,
  requirePermission('canEditSettingsAndTemplates'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = updateStoreSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات الإعدادات غير صالحة' });
      return;
    }
    const db = getDb();
    const merchant = db.merchants.find((m) => m.id === req.auth!.merchantId) || db.merchants[0];
    const store = db.stores.find((s) => s.merchantId === merchant.id && !s.deletedAt) || db.stores[0];
    const now = new Date().toISOString();

    merchant.returnShippingCostTnd = parsed.data.returnShippingCostTnd;
    merchant.city = parsed.data.city;
    merchant.updatedAt = now;

    store.name = parsed.data.storeName;
    store.city = parsed.data.city;
    store.whatsappPhone = parsed.data.whatsappPhone;
    store.platform = parsed.data.platform;
    store.reminder2DelayMinutes = parsed.data.reminder2DelayMinutes;
    store.reminder3DelayMinutes = parsed.data.reminder3DelayMinutes;
    store.updatedAt = now;

    saveDb(db);
    res.json({ merchant, store });
  },
);

apiRouter.post(
  '/settings/logo',
  requireAuth,
  requirePermission('canEditSettingsAndTemplates'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = uploadLogoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'ملف الشعار غير صالح' });
      return;
    }
    const db = getDb();
    const store = db.stores.find((s) => s.merchantId === req.auth!.merchantId && !s.deletedAt);
    if (!store) {
      res.status(404).json({ error: 'المتجر غير موجود' });
      return;
    }
    store.logoUrl = parsed.data.dataUrl;
    store.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ store });
  },
);

apiRouter.post(
  '/settings/regenerate-webhook',
  requireAuth,
  requirePermission('canEditSettingsAndTemplates'),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const store = db.stores.find((s) => s.merchantId === req.auth!.merchantId && !s.deletedAt);
    if (!store) {
      res.status(404).json({ error: 'المتجر غير موجود' });
      return;
    }
    store.webhookSecret = `whsec_${crypto.randomBytes(10).toString('hex')}`;
    store.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ store });
  },
);

apiRouter.post(
  '/settings/templates/test',
  requireAuth,
  requirePermission('canEditSettingsAndTemplates'),
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = testTemplateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات الاختبار غير صالحة' });
      return;
    }
    const db = getDb();
    const store = db.stores.find((s) => s.merchantId === req.auth!.merchantId && !s.deletedAt) || db.stores[0];
    const rendered = renderDarijaTemplate(parsed.data.bodyDarija, {
      customerName: 'سارة محمد',
      orderCode: 'AK-TEST-99',
      productName: 'حذاء رياضي كلاسيك',
      totalAmount: '185',
      city: 'تونس العاصمة',
      storeName: store.name,
    });

    const result = await dispatchWhatsAppCloudMessage({
      toPhone: parsed.data.testPhone,
      body: `[رسالة اختبار] ${rendered}`,
      store,
    });

    const tpl = db.whatsappTemplates.find(
      (t) => t.merchantId === req.auth!.merchantId && t.step === parsed.data.step,
    );
    if (tpl) {
      tpl.previewTestedAt = new Date().toISOString();
      tpl.lastTestPhone = parsed.data.testPhone;
      tpl.updatedAt = tpl.previewTestedAt;
      saveDb(db);
    }

    res.json({
      ok: true,
      renderedPreview: rendered,
      deliveryStatus: result.deliveryStatus,
      mode: result.mode,
    });
  },
);

apiRouter.put(
  '/settings/templates',
  requireAuth,
  requirePermission('canEditSettingsAndTemplates'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = saveTemplateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'يجب معاينة القالب قبل الحفظ' });
      return;
    }
    const db = getDb();
    const tpl = db.whatsappTemplates.find(
      (t) => t.merchantId === req.auth!.merchantId && t.step === parsed.data.step,
    );
    if (!tpl) {
      res.status(404).json({ error: 'القالب غير موجود' });
      return;
    }
    tpl.title = parsed.data.title;
    tpl.bodyDarija = parsed.data.bodyDarija;
    tpl.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ template: tpl });
  },
);

apiRouter.post(
  '/settings/team',
  requireAuth,
  requirePermission('canManageTeam'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = createTeamMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات العضو غير صالحة' });
      return;
    }
    const db = getDb();
    const exists = db.users.some(
      (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase() && !u.deletedAt,
    );
    if (exists) {
      res.status(409).json({ error: 'البريد الإلكتروني مسجل مسبقاً في الفريق' });
      return;
    }

    const creds = hashPassword(parsed.data.password);
    const now = new Date().toISOString();
    const newUser = {
      id: generateId('user'),
      merchantId: req.auth!.merchantId,
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      active: true,
      passwordHash: creds.hash,
      passwordSalt: creds.salt,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(newUser);
    saveDb(db);
    res.status(201).json({ member: sanitizeUser(newUser) });
  },
);

apiRouter.patch(
  '/settings/team/:id',
  requireAuth,
  requirePermission('canManageTeam'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = updateTeamMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'تحديث غير صالح' });
      return;
    }
    const db = getDb();
    const member = db.users.find(
      (u) => u.id === req.params.id && u.merchantId === req.auth!.merchantId && !u.deletedAt,
    );
    if (!member) {
      res.status(404).json({ error: 'العضو غير موجود' });
      return;
    }
    if (member.id === req.auth!.sub && parsed.data.active === false) {
      res.status(400).json({ error: 'لا يمكنك تعطيل حسابك الحالي' });
      return;
    }
    if (parsed.data.role !== undefined) member.role = parsed.data.role;
    if (parsed.data.active !== undefined) member.active = parsed.data.active;
    member.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ member: sanitizeUser(member) });
  },
);

// ==========================================
// SCREEN 8: REPORTS
// ==========================================
apiRouter.get(
  '/reports',
  requireAuth,
  requirePermission('canViewReports'),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const summary = getReportsSummary(db, req.auth!.merchantId);
    res.json(summary);
  },
);

// Demo Reset endpoint (useful for QA)
apiRouter.post('/demo/reset', requireAuth, requirePermission('canManageTeam'), (_req, res) => {
  const db = resetDbToSeed();
  res.json({ ok: true, ordersCount: db.orders.length });
});

// ==========================================
// EXTERNAL WEBHOOKS (WHATSAPP CLOUD API & STORE)
// ==========================================
apiRouter.get('/webhooks/whatsapp', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'akkedha_webhook_verify_2026';

  if (mode === 'subscribe' && token === verifyToken && typeof challenge === 'string') {
    res.status(200).send(challenge);
    return;
  }
  res.sendStatus(403);
});

apiRouter.post('/webhooks/whatsapp', async (req: Request, res: Response) => {
  try {
    const entry = req.body?.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const messageObj = change?.messages?.[0];
    if (messageObj?.from && messageObj?.text?.body) {
      await handleInboundCustomerMessage({
        fromPhone: messageObj.from,
        body: messageObj.text.body,
        externalMessageId: messageObj.id,
      });
    }
    res.sendStatus(200);
  } catch (err) {
    console.error('WhatsApp webhook error:', err);
    res.sendStatus(200);
  }
});

apiRouter.post('/webhooks/store/:webhookSecret', async (req: Request, res: Response) => {
  const db = getDb();
  const store = db.stores.find(
    (s) => s.webhookSecret === req.params.webhookSecret && !s.deletedAt,
  );
  if (!store) {
    res.status(401).json({ error: 'Invalid store webhook secret' });
    return;
  }
  const parsed = storeWebhookPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order payload' });
    return;
  }

  const order = await createOrderAndStartConfirmation({
    merchantId: store.merchantId,
    customerName: parsed.data.customerName,
    phone: parsed.data.phone,
    productName: parsed.data.productName,
    totalAmountTnd: parsed.data.totalAmountTnd,
    city: parsed.data.city,
    address: parsed.data.address,
    merchantNotes: parsed.data.merchantNotes || '',
    source: store.platform,
    actorName: `ويب هوك ${store.name}`,
    actorType: 'SYSTEM',
  });

  res.status(201).json({ ok: true, orderId: order.id, orderCode: order.orderCode });
});

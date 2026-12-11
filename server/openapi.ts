export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'AKKEDHA (أكدها) API',
    version: '1.0.0',
    description:
      'REST API for AKKEDHA COD Order Confirmation & WhatsApp Automation Platform (Tunisia)',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ BearerAuth: [] }],
  paths: {
    '/auth/login': {
      post: {
        summary: 'Authenticate merchant user with email & password (returns JWT + Refresh Token)',
        security: [],
      },
    },
    '/auth/refresh': {
      post: {
        summary: 'Refresh JWT access token using refresh token',
        security: [],
      },
    },
    '/dashboard': {
      get: {
        summary: 'Screen 1: Dashboard 6 KPIs, oldest-first pending orders, recent WhatsApp threads',
      },
    },
    '/orders': {
      get: {
        summary: 'Screen 2: List all orders with status filter, search, and oldest-first ordering',
      },
      post: {
        summary: 'Screen 6: Create manual COD order and trigger immediate WhatsApp confirmation',
      },
    },
    '/orders/{id}': {
      get: { summary: 'Screen 3: Order details with customer, status history, messages, reminders' },
      delete: { summary: 'Soft-delete order (requires merchant confirmation)' },
    },
    '/orders/{id}/status': {
      patch: { summary: 'Confirm, cancel, or mark order as needs call (stops reminders)' },
    },
    '/orders/{id}/trigger-reminder': {
      post: { summary: 'Send next scheduled reminder (enforces max 3 confirmation messages)' },
    },
    '/conversations': {
      get: { summary: 'Screen 4: List active WhatsApp confirmation conversations' },
    },
    '/conversations/{orderId}/messages': {
      post: { summary: 'Send merchant reply to customer on WhatsApp' },
    },
    '/conversations/{orderId}/simulate-reply': {
      post: { summary: 'Simulate inbound customer WhatsApp reply and run Darija intent parser' },
    },
    '/customers': {
      get: { summary: 'Screen 5: List customers with order counts and confirmation/cancellation rates' },
    },
    '/customers/{id}': {
      delete: { summary: 'Soft-delete customer (OWNER permission only)' },
    },
    '/settings': {
      get: { summary: 'Screen 7: Get store info, templates, reminder timings, and team members' },
      patch: { summary: 'Update store settings and reminder schedule' },
    },
    '/settings/templates/test': {
      post: { summary: 'Test Tunisian Darija WhatsApp template on a test phone before saving' },
    },
    '/settings/templates': {
      put: { summary: 'Save WhatsApp template after preview verification' },
    },
    '/settings/team': {
      post: { summary: 'Add team member with RBAC role (OWNER only)' },
    },
    '/reports': {
      get: { summary: 'Screen 8: Weekly confirmed, cancelled, saved amount, and 7-day chart' },
    },
    '/webhooks/whatsapp': {
      get: { summary: 'Meta WhatsApp Cloud API webhook verification challenge', security: [] },
      post: { summary: 'Meta WhatsApp Cloud API inbound message webhook', security: [] },
    },
    '/webhooks/store/{webhookSecret}': {
      post: { summary: 'External e-commerce store (Shopify/Salla/Custom) new COD order webhook', security: [] },
    },
  },
};

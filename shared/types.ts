export enum UserRole {
  OWNER = 'OWNER',
  MANAGER = 'MANAGER',
  AGENT = 'AGENT',
}

export enum OrderStatus {
  PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  NEEDS_CALL = 'NEEDS_CALL',
}

export enum MessageDirection {
  OUTBOUND = 'OUTBOUND',
  INBOUND = 'INBOUND',
}

export enum MessageDeliveryStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ',
  FAILED = 'FAILED',
}

export enum ReminderJobStatus {
  SCHEDULED = 'SCHEDULED',
  SENT = 'SENT',
  CANCELLED_ON_REPLY = 'CANCELLED_ON_REPLY',
  CANCELLED_ON_STATUS = 'CANCELLED_ON_STATUS',
  SKIPPED_MAX_REACHED = 'SKIPPED_MAX_REACHED',
}

export enum StorePlatform {
  MANUAL = 'MANUAL',
  SHOPIFY = 'SHOPIFY',
  SALLA = 'SALLA',
  WOOCOMMERCE = 'WOOCOMMERCE',
  CUSTOM_WEBHOOK = 'CUSTOM_WEBHOOK',
}

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Merchant extends BaseEntity {
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  licenseType: 'ONE_TIME_OWNED';
  returnShippingCostTnd: number;
}

export interface Store extends BaseEntity {
  merchantId: string;
  name: string;
  logoUrl: string | null;
  whatsappPhone: string;
  whatsappPhoneNumberId: string | null;
  city: string;
  platform: StorePlatform;
  webhookSecret: string;
  reminder2DelayMinutes: number;
  reminder3DelayMinutes: number;
  maxConfirmationMessages: number;
  stopReminderOnReply: boolean;
  deletedAt: string | null;
}

export interface User extends BaseEntity {
  merchantId: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  deletedAt: string | null;
}

export interface UserRecord extends User {
  passwordHash: string;
  passwordSalt: string;
}

export interface Customer extends BaseEntity {
  merchantId: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  totalOrders: number;
  confirmedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  confirmationRate: number;
  cancellationRate: number;
  isHighCancellationRisk: boolean;
  deletedAt: string | null;
}

export interface Order extends BaseEntity {
  merchantId: string;
  storeId: string;
  customerId: string;
  orderCode: string;
  productName: string;
  totalAmountTnd: number;
  shippingCostSavedTnd: number;
  city: string;
  address: string;
  merchantNotes: string;
  source: StorePlatform;
  status: OrderStatus;
  confirmationMessagesSent: number;
  customerReplied: boolean;
  confirmedAt: string | null;
  cancelledAt: string | null;
  deletedAt: string | null;
}

export interface OrderStatusHistory extends BaseEntity {
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string;
  actorType: 'SYSTEM' | 'CUSTOMER_WHATSAPP' | 'MERCHANT_USER';
  actorName: string;
}

export interface WhatsAppMessage extends BaseEntity {
  merchantId: string;
  orderId: string;
  customerId: string;
  direction: MessageDirection;
  body: string;
  templateStep: 1 | 2 | 3 | null;
  deliveryStatus: MessageDeliveryStatus;
  externalMessageId: string | null;
  detectedIntent: OrderStatus | null;
}

export interface WhatsAppTemplate extends BaseEntity {
  merchantId: string;
  step: 1 | 2 | 3;
  title: string;
  bodyDarija: string;
  previewTestedAt: string | null;
  lastTestPhone: string | null;
}

export interface ReminderJob extends BaseEntity {
  merchantId: string;
  orderId: string;
  customerId: string;
  step: 2 | 3;
  scheduledFor: string;
  executedAt: string | null;
  status: ReminderJobStatus;
  note: string;
}

export interface ReportDaily extends BaseEntity {
  merchantId: string;
  date: string;
  dayLabelAr: string;
  confirmedCount: number;
  cancelledCount: number;
  pendingCount: number;
  needsCallCount: number;
  savedAmountTnd: number;
  highCancellationAlert: boolean;
}

export interface OrderWithRelations extends Order {
  customer: Customer;
  history: OrderStatusHistory[];
  messages: WhatsAppMessage[];
  reminders: ReminderJob[];
}

export interface ConversationThread {
  orderId: string;
  orderCode: string;
  orderStatus: OrderStatus;
  productName: string;
  totalAmountTnd: number;
  confirmationMessagesSent: number;
  customerReplied: boolean;
  customer: Customer;
  lastMessage: WhatsAppMessage | null;
  messages: WhatsAppMessage[];
  pendingRemindersCount: number;
}

export interface DashboardSummary {
  merchant: Merchant;
  store: Store;
  kpis: {
    pendingCount: number;
    confirmedCount: number;
    cancelledCount: number;
    savedAmountTnd: number;
    needsCallCount: number;
    confirmationRatePercent: number;
  };
  pendingOrdersOldestFirst: OrderWithRelations[];
  recentConversations: ConversationThread[];
  whatsappMode: 'CLOUD_API' | 'SANDBOX_SIMULATOR';
}

export interface ReportsSummary {
  confirmedThisWeek: number;
  cancelledThisWeek: number;
  savedThisWeekTnd: number;
  confirmationRatePercent: number;
  dailyBreakdown: ReportDaily[];
  highCancellationDays: ReportDaily[];
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
  merchant: Merchant;
}

export interface RolePermissionMatrix {
  role: UserRole;
  labelAr: string;
  canViewDashboard: boolean;
  canConfirmOrCancelOrders: boolean;
  canAddOrders: boolean;
  canChatWhatsApp: boolean;
  canSoftDeleteCustomer: boolean;
  canEditSettingsAndTemplates: boolean;
  canManageTeam: boolean;
  canViewReports: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissionMatrix> = {
  [UserRole.OWNER]: {
    role: UserRole.OWNER,
    labelAr: 'مالك المتجر',
    canViewDashboard: true,
    canConfirmOrCancelOrders: true,
    canAddOrders: true,
    canChatWhatsApp: true,
    canSoftDeleteCustomer: true,
    canEditSettingsAndTemplates: true,
    canManageTeam: true,
    canViewReports: true,
  },
  [UserRole.MANAGER]: {
    role: UserRole.MANAGER,
    labelAr: 'مدير العمليات',
    canViewDashboard: true,
    canConfirmOrCancelOrders: true,
    canAddOrders: true,
    canChatWhatsApp: true,
    canSoftDeleteCustomer: false,
    canEditSettingsAndTemplates: true,
    canManageTeam: false,
    canViewReports: true,
  },
  [UserRole.AGENT]: {
    role: UserRole.AGENT,
    labelAr: 'موظف تأكيد الطلبات',
    canViewDashboard: true,
    canConfirmOrCancelOrders: true,
    canAddOrders: true,
    canChatWhatsApp: true,
    canSoftDeleteCustomer: false,
    canEditSettingsAndTemplates: false,
    canManageTeam: false,
    canViewReports: false,
  },
};

export const TUNISIAN_CITIES: string[] = [
  'تونس العاصمة',
  'أريانة',
  'بن عروس',
  'منوبة',
  'صفاقس',
  'سوسة',
  'نابل',
  'بنزرت',
  'القيروان',
  'المنستير',
  'المهدية',
  'قابس',
  'مدنين',
  'قفصة',
  'سيدي بوزيد',
  'القصرين',
  'توزر',
  'قبلي',
  'تطاوين',
  'باجة',
  'جندوبة',
  'الكاف',
  'سليانة',
  'زغوان',
];

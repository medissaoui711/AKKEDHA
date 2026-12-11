import { OrderStatus, StorePlatform, UserRole } from '../../shared/types.ts';

export function formatTnd(amount: number): string {
  return `${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })} ت.د`;
}

export function formatDateTimeAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-TN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatTimeOnlyAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-TN', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatElapsedAr(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} ي`;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  [OrderStatus.PENDING_CONFIRMATION]: {
    label: 'بانتظار التأكيد',
    color: '#92400E',
    bg: '#FEF3C7',
    border: '#F59E0B',
  },
  [OrderStatus.CONFIRMED]: {
    label: 'مؤكد',
    color: '#065F46',
    bg: '#D1FAE5',
    border: '#00A651',
  },
  [OrderStatus.CANCELLED]: {
    label: 'ملغى',
    color: '#991B1B',
    bg: '#FEE2E2',
    border: '#E30613',
  },
  [OrderStatus.NEEDS_CALL]: {
    label: 'يحتاج مكالمة',
    color: '#0F1F1A',
    bg: '#E5EAE7',
    border: '#0F1F1A',
  },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.OWNER]: 'مالك المتجر',
  [UserRole.MANAGER]: 'مدير العمليات',
  [UserRole.AGENT]: 'موظف تأكيد',
};

export const PLATFORM_LABELS: Record<StorePlatform, string> = {
  [StorePlatform.MANUAL]: 'إضافة يدوية',
  [StorePlatform.SHOPIFY]: 'Shopify',
  [StorePlatform.SALLA]: 'سلة (Salla)',
  [StorePlatform.WOOCOMMERCE]: 'متجر إلكتروني',
  [StorePlatform.CUSTOM_WEBHOOK]: 'Webhook مخصص',
};

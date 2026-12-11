import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { Merchant, RolePermissionMatrix, User } from '../../shared/types.ts';
import { ROLE_LABELS } from '../lib/format.ts';
import { BrandMark } from './BrandMark.tsx';

export type ScreenId =
  | 'dashboard'
  | 'orders'
  | 'order-details'
  | 'whatsapp'
  | 'customers'
  | 'new-order'
  | 'settings'
  | 'reports';

interface NavItem {
  id: ScreenId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
  visible: boolean;
}

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  user: User;
  merchant: Merchant;
  permissions: RolePermissionMatrix;
  pendingCount: number;
  activeChatsCount: number;
  onRefresh: () => void;
  refreshing: boolean;
  onLogout: () => void;
  screenTitle: string;
  screenSubtitle: string;
  children: ReactNode;
}

export function AppShell({
  activeScreen,
  onNavigate,
  user,
  merchant,
  permissions,
  pendingCount,
  activeChatsCount,
  onRefresh,
  refreshing,
  onLogout,
  screenTitle,
  screenSubtitle,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Exact 8-screen order from Akkedha-Dashboard-Screens.pdf
  const rawNavItems: NavItem[] = [
    {
      id: 'dashboard',
      label: '1. لوحة التحكم',
      icon: LayoutDashboard,
      visible: permissions.canViewDashboard,
    },
    {
      id: 'orders',
      label: '2. الطلبات',
      icon: ClipboardList,
      badge: pendingCount,
      visible: permissions.canViewDashboard,
    },
    {
      id: 'order-details',
      label: '3. تفاصيل الطلب',
      icon: FileText,
      visible: permissions.canViewDashboard,
    },
    {
      id: 'whatsapp',
      label: '4. محادثات واتساب',
      icon: MessageCircle,
      badge: activeChatsCount,
      visible: permissions.canChatWhatsApp,
    },
    {
      id: 'customers',
      label: '5. العملاء',
      icon: Users,
      visible: permissions.canViewDashboard,
    },
    {
      id: 'new-order',
      label: '6. إضافة طلب جديد',
      icon: Plus,
      visible: permissions.canAddOrders,
    },
    {
      id: 'settings',
      label: '7. الإعدادات',
      icon: Settings,
      visible: permissions.canEditSettingsAndTemplates,
    },
    {
      id: 'reports',
      label: '8. التقارير',
      icon: BarChart3,
      visible: permissions.canViewReports,
    },
  ];
  const navItems: NavItem[] = rawNavItems.filter((item) => item.visible);

  const handleSelect = (id: ScreenId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6FBF7] text-[#0F1F1A] flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar (RTL right side) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-[#0F1F1A] text-white flex-col justify-between sticky top-0 h-screen">
        <div>
          {/* Brand Header */}
          <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
            <BrandMark size={40} className="shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-white truncate">
                AKKEDHA · أكدها
              </div>
              <div className="text-[11px] text-white/65 truncate">{merchant.name}</div>
            </div>
          </div>

          {/* 8 Screens Navigation */}
          <nav className="p-3 space-y-1 overflow-y-auto" aria-label="القائمة الرئيسية">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#00A651] text-white font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`font-mono-num text-xs px-1.5 py-0.5 rounded ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-white/90'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#00A651]/20 border border-[#00A651]/40 flex items-center justify-center text-sm font-bold text-[#00A651] shrink-0">
              {user.name.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{user.name}</div>
              <div className="text-xs text-white/60 truncate">{ROLE_LABELS[user.role]}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (compact <= 56px) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0F1F1A] text-white px-4 h-14 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-10 h-10 -mr-2 flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="فتح القائمة"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandMark size={30} className="shrink-0" />
          <span className="font-display font-bold text-sm truncate">{screenTitle}</span>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('new-order')}
          className="min-h-[36px] px-3 py-1.5 bg-[#00A651] text-white text-xs font-bold rounded-lg flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>طلب جديد</span>
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-[#0F1F1A] text-white h-full flex flex-col justify-between p-4 z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <BrandMark size={36} />
                  <div>
                    <div className="font-display font-bold text-sm">AKKEDHA · أكدها</div>
                    <div className="text-[11px] text-white/60">{merchant.name}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
                  aria-label="إغلاق القائمة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                        isActive ? 'bg-[#00A651] text-white' : 'text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="font-mono-num text-xs px-1.5 py-0.5 rounded bg-white/15">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-4 border-t border-white/10">
              <div className="text-sm font-semibold">{user.name}</div>
              <div className="text-xs text-white/60 mb-3">{ROLE_LABELS[user.role]}</div>
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg bg-white/10 text-xs font-medium cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-8">
        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between gap-6 bg-white border-b border-[#0F1F1A]/10 px-8 py-4">
          <div className="min-w-0">
            <h1 className="font-display text-xl font-extrabold text-[#0F1F1A] truncate">
              {screenTitle}
            </h1>
            <p className="text-xs text-[#0F1F1A]/65 mt-0.5 truncate">{screenSubtitle}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#0F1F1A]/15 bg-white hover:bg-[#F6FBF7] text-xs font-semibold text-[#0F1F1A] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
            {permissions.canAddOrders && (
              <button
                type="button"
                onClick={() => handleSelect('new-order')}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#00A651] hover:bg-[#008f45] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>طلب جديد</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 max-w-[1240px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb Navigation (<= 56px height, < 10% viewport) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#0F1F1A]/10 h-14 grid grid-cols-4"
        aria-label="تنقل سريع"
      >
        {(
          [
            { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
            { id: 'orders', label: 'الطلبات', icon: ClipboardList },
            { id: 'whatsapp', label: 'واتساب', icon: MessageCircle },
            { id: 'reports', label: 'التقارير', icon: BarChart3 },
          ] as Array<{ id: ScreenId; label: string; icon: typeof LayoutDashboard }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                active ? 'text-[#00A651]' : 'text-[#0F1F1A]/65'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

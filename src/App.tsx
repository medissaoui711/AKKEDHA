import { useCallback, useEffect, useState } from 'react';
import {
  OrderStatus,
  ROLE_PERMISSIONS,
  type ConversationThread,
  type DashboardSummary,
  type Merchant,
  type OrderWithRelations,
  type ReportsSummary,
  type RolePermissionMatrix,
  type User,
} from '../shared/types.ts';
import { AppShell, type ScreenId } from './components/AppShell.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import {
  api,
  clearStoredTokens,
  getStoredTokens,
  type CustomerWithOrders,
  type LoginResponse,
  type SettingsResponse,
} from './lib/api.ts';
import { CustomersScreen } from './screens/CustomersScreen.tsx';
import { DashboardScreen } from './screens/DashboardScreen.tsx';
import { NewOrderScreen } from './screens/NewOrderScreen.tsx';
import { OrderDetailsScreen } from './screens/OrderDetailsScreen.tsx';
import { OrdersScreen } from './screens/OrdersScreen.tsx';
import { ReportsScreen } from './screens/ReportsScreen.tsx';
import { SettingsScreen } from './screens/SettingsScreen.tsx';
import { WhatsAppScreen } from './screens/WhatsAppScreen.tsx';

const SCREEN_META: Record<ScreenId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'لوحة التحكم',
    subtitle: 'الصفحة الأولى التي يراها التاجر عند الدخول · ملخص التأكيد اليومي',
  },
  orders: {
    title: 'الطلبات',
    subtitle: 'القائمة الكاملة مع البحث والفلاتر · الترتيب الأقدم أولاً',
  },
  'order-details': {
    title: 'تفاصيل الطلب',
    subtitle: 'طلب واحد · كل شيء في صفحة واحدة',
  },
  whatsapp: {
    title: 'محادثات واتساب',
    subtitle: 'المحادثة هي مكان التأكيد ليست مجرد إشعار',
  },
  customers: {
    title: 'العملاء',
    subtitle: 'من يطلب كثيراً ومن يلغي كثيراً',
  },
  'new-order': {
    title: 'إضافة طلب جديد',
    subtitle: 'إضافة يدوية عندما يطلب الزبون بالهاتف أو في المتجر',
  },
  settings: {
    title: 'الإعدادات',
    subtitle: 'التحكم في المتجر والرسائل وتوقيت التذكير وفريق العمل',
  },
  reports: {
    title: 'التقارير',
    subtitle: 'أرقام واضحة بلا رسوم معقدة · آخر سبعة أيام',
  },
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [permissions, setPermissions] = useState<RolePermissionMatrix | null>(null);

  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedChatOrderId, setSelectedChatOrderId] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [orders, setOrders] = useState<OrderWithRelations[]>([]);
  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [customers, setCustomers] = useState<CustomerWithOrders[]>([]);
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [reports, setReports] = useState<ReportsSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const loadAllData = useCallback(async (perms: RolePermissionMatrix) => {
    setRefreshing(true);
    setGlobalError(null);
    try {
      const [dashRes, ordersRes, convRes, custRes] = await Promise.all([
        api.getDashboard(),
        api.getOrders({ sort: 'oldest' }),
        api.getConversations(),
        api.getCustomers(),
      ]);
      setDashboard(dashRes);
      setOrders(ordersRes.orders);
      setConversations(convRes.conversations);
      setCustomers(custRes.customers);

      setSelectedOrderId((prev) => {
        if (prev && ordersRes.orders.some((o) => o.id === prev)) return prev;
        return ordersRes.orders[0]?.id || null;
      });
      setSelectedChatOrderId((prev) => {
        if (prev && convRes.conversations.some((c) => c.orderId === prev)) return prev;
        return convRes.conversations[0]?.orderId || null;
      });

      if (perms.canEditSettingsAndTemplates) {
        const setRes = await api.getSettings();
        setSettings(setRes);
      }
      if (perms.canViewReports) {
        const repRes = await api.getReports();
        setReports(repRes);
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'تعذر تحميل بيانات لوحة التحكم');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setAuthReady(true);
      return;
    }
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        setMerchant(res.merchant);
        setPermissions(res.permissions);
        await loadAllData(res.permissions);
      })
      .catch(() => {
        clearStoredTokens();
      })
      .finally(() => {
        setAuthReady(true);
      });
  }, [loadAllData]);

  const handleLoginSuccess = async (session: LoginResponse) => {
    const perms = session.permissions || ROLE_PERMISSIONS[session.user.role];
    setUser(session.user);
    setMerchant(session.merchant);
    setPermissions(perms);
    setActiveScreen('dashboard');
    await loadAllData(perms);
  };

  const handleLogout = () => {
    clearStoredTokens();
    setUser(null);
    setMerchant(null);
    setPermissions(null);
    setDashboard(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6FBF7] flex items-center justify-center text-sm font-bold text-[#0F1F1A]">
        جاري تحميل منصة أكدها...
      </div>
    );
  }

  if (!user || !merchant || !permissions) {
    return <LoginScreen onSuccess={handleLoginSuccess} />;
  }

  const refreshNow = async () => {
    await loadAllData(permissions);
  };

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setActiveScreen('order-details');
  };

  const handleSelectConversation = (orderId: string) => {
    setSelectedChatOrderId(orderId);
    setActiveScreen('whatsapp');
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await api.updateOrderStatus(orderId, status);
    await refreshNow();
  };

  const handleSaveOrderNotes = async (orderId: string, notes: string) => {
    await api.updateOrderNotes(orderId, notes);
    await refreshNow();
  };

  const handleTriggerReminder = async (orderId: string) => {
    await api.triggerReminder(orderId);
    await refreshNow();
  };

  const handleSoftDeleteOrder = async (orderId: string) => {
    await api.softDeleteOrder(orderId);
    await refreshNow();
    setActiveScreen('orders');
  };

  const handleSendMessage = async (orderId: string, body: string) => {
    await api.sendMessage(orderId, body);
    await refreshNow();
  };

  const handleSimulateReply = async (orderId: string, body: string) => {
    await api.simulateCustomerReply(orderId, body);
    await refreshNow();
  };

  const handleSoftDeleteCustomer = async (customerId: string) => {
    await api.softDeleteCustomer(customerId);
    await refreshNow();
  };

  const handleCreateOrder = async (payload: {
    customerName: string;
    phone: string;
    productName: string;
    totalAmountTnd: number;
    city: string;
    address: string;
    merchantNotes: string;
  }) => {
    const res = await api.createOrder(payload);
    await refreshNow();
    setSelectedOrderId(res.order.id);
    setActiveScreen('order-details');
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || orders[0] || null;
  const meta = SCREEN_META[activeScreen];

  return (
    <AppShell
      activeScreen={activeScreen}
      onNavigate={setActiveScreen}
      user={user}
      merchant={merchant}
      permissions={permissions}
      pendingCount={dashboard?.kpis.pendingCount || 0}
      activeChatsCount={conversations.length}
      onRefresh={refreshNow}
      refreshing={refreshing}
      onLogout={handleLogout}
      screenTitle={meta.title}
      screenSubtitle={meta.subtitle}
    >
      {globalError && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#E30613]/10 border border-[#E30613]/25 text-xs font-bold text-[#E30613]">
          {globalError}
        </div>
      )}

      {!dashboard ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-28 bg-white border border-[#0F1F1A]/10 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {activeScreen === 'dashboard' && (
            <DashboardScreen
              data={dashboard}
              user={user}
              onNavigate={setActiveScreen}
              onSelectOrder={handleSelectOrder}
              onSelectConversation={handleSelectConversation}
              onQuickStatusChange={handleUpdateOrderStatus}
            />
          )}

          {activeScreen === 'orders' && (
            <OrdersScreen
              orders={orders}
              onSelectOrder={handleSelectOrder}
              onCreateNewOrder={() => setActiveScreen('new-order')}
            />
          )}

          {activeScreen === 'order-details' && (
            <OrderDetailsScreen
              order={selectedOrder}
              allOrders={orders}
              permissions={permissions}
              onSelectOrderId={setSelectedOrderId}
              onBackToOrders={() => setActiveScreen('orders')}
              onOpenChat={handleSelectConversation}
              onUpdateStatus={handleUpdateOrderStatus}
              onSaveNotes={handleSaveOrderNotes}
              onTriggerReminder={handleTriggerReminder}
              onSoftDeleteOrder={handleSoftDeleteOrder}
            />
          )}

          {activeScreen === 'whatsapp' && (
            <WhatsAppScreen
              conversations={conversations}
              selectedOrderId={selectedChatOrderId}
              onSelectOrderId={setSelectedChatOrderId}
              onOpenOrderDetails={handleSelectOrder}
              onSendMessage={handleSendMessage}
              onSimulateReply={handleSimulateReply}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          )}

          {activeScreen === 'customers' && (
            <CustomersScreen
              customers={customers}
              permissions={permissions}
              onSelectOrder={handleSelectOrder}
              onSoftDeleteCustomer={handleSoftDeleteCustomer}
            />
          )}

          {activeScreen === 'new-order' && (
            <NewOrderScreen onCreateOrder={handleCreateOrder} />
          )}

          {activeScreen === 'settings' && settings && (
            <SettingsScreen
              settings={settings}
              currentUserRole={user.role}
              onRefresh={refreshNow}
            />
          )}

          {activeScreen === 'reports' && reports && <ReportsScreen reports={reports} />}
        </>
      )}
    </AppShell>
  );
}

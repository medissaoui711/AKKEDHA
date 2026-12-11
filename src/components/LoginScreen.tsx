import { useState, type FormEvent } from 'react';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { UserRole } from '../../shared/types.ts';
import { api, setStoredTokens, type LoginResponse } from '../lib/api.ts';
import { BrandMark } from './BrandMark.tsx';

interface LoginScreenProps {
  onSuccess: (session: LoginResponse) => void;
}

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState('mohamed@akkedha.tn');
  const [password, setPassword] = useState('Akkedha2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(email, password);
      setStoredTokens(res.accessToken, res.refreshToken);
      onSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.demoLogin(role);
      setStoredTokens(res.accessToken, res.refreshToken);
      onSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الدخول التجريبي');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6FBF7] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandMark size={64} className="mb-4" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F1F1A] tracking-tight">
            AKKEDHA · أكدها
          </h1>
          <p className="mt-2 text-sm text-[#0F1F1A]/70 max-w-sm">
            منصة تأكيد طلبات الدفع عند الاستلام (COD) في تونس عبر واتساب قبل الشحن
          </p>
        </div>

        <div className="bg-white border border-[#0F1F1A]/10 rounded-xl p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-[#0F1F1A] mb-1.5"
              >
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#0F1F1A]/45 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pr-10 pl-3 py-2.5 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#0F1F1A] mb-1.5"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#0F1F1A]/45 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pr-10 pl-3 py-2.5 text-sm bg-[#F6FBF7] border border-[#0F1F1A]/15 rounded-lg text-[#0F1F1A] focus:outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
                  dir="ltr"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#E30613]/10 border border-[#E30613]/25 text-xs font-medium text-[#E30613]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] py-2.5 px-4 bg-[#00A651] hover:bg-[#008f45] text-white font-bold text-sm rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'جاري التحقق...' : 'دخول إلى لوحة التحكم'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#0F1F1A]/10">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F1F1A]/70 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#00A651]" />
              <span>دخول تجريبي سريع حسب الصلاحية (RBAC)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin(UserRole.OWNER)}
                className="min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg border border-[#00A651]/30 bg-[#00A651]/10 text-[#0F1F1A] hover:bg-[#00A651]/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                مالك المتجر
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin(UserRole.MANAGER)}
                className="min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg border border-[#0F1F1A]/15 bg-[#F6FBF7] text-[#0F1F1A] hover:bg-[#0F1F1A]/5 transition-colors cursor-pointer whitespace-nowrap"
              >
                مدير العمليات
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin(UserRole.AGENT)}
                className="min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg border border-[#0F1F1A]/15 bg-[#F6FBF7] text-[#0F1F1A] hover:bg-[#0F1F1A]/5 transition-colors cursor-pointer whitespace-nowrap"
              >
                موظف تأكيد
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#0F1F1A]/55">
          نسخة مملوكة للتاجر مرة واحدة · akkedha.tn
        </p>
      </div>
    </div>
  );
}

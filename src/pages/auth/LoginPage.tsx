import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getDashboardPath, ROLE_LABELS } from '../../utils/rbac';

const DEMO_PORTALS = [
  { role: 'buyer', label: 'Buyer demo' },
  { role: 'seller', label: 'Seller demo' },
  { role: 'both', label: 'Buyer + Seller demo' },
] as const;

export const LoginPage: React.FC = () => {
  const { user, isLoading, login, logout, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showDemo, setShowDemo] = useState(false);

  useEffect(() => {
    let active = true;
    authService.getSignInOptions().then((options) => {
      if (active) setShowDemo(options.allowDemoAuth);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const account = await login({ email: email.trim(), password });
      navigate(getDashboardPath(account.role), { replace: true });
    } catch (error) {
      setError((error as { message?: string }).message || 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (role: (typeof DEMO_PORTALS)[number]['role']) => {
    setError('');
    setBusy(true);
    try {
      const account = await switchDemoRole(role);
      navigate(getDashboardPath(account.role), { replace: true });
    } catch (error) {
      setError((error as { message?: string }).message || 'Unable to open the demo portal.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setError('');
    setEmail('');
    setPassword('');
    try {
      await logout();
    } finally {
      setBusy(false);
    }
  };

  const primaryButton = 'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2457C5] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1D46A3] disabled:opacity-60';
  const input = 'mt-1.5 min-h-11 w-full rounded-lg border border-[#CED7E2] bg-white px-3 py-2 text-sm text-[#172B43] focus:border-[#2457C5] focus:outline-none focus:ring-2 focus:ring-[#2457C5]/20';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5F7FA] px-4 py-10 sm:py-16">
      <section aria-labelledby="sign-in-title" className="mx-auto max-w-md rounded-xl border border-[#E5EAF0] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 border-b border-[#E5EAF0] pb-5">
          <BrandLogo variant="light" />
        </div>
        <h1 id="sign-in-title" className="font-display text-2xl font-bold text-[#10243A]">
          {user ? 'Your account' : 'Sign in'}
        </h1>

        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="mt-4 text-sm text-[#526176]">Checking your session…</p>
        ) : user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg bg-[#F5F7FA] p-4 text-sm">
              <p className="font-semibold text-[#172B43]">{ROLE_LABELS[user.role]}</p>
              <p className="mt-1 break-all text-[#526176]">{user.email}</p>
            </div>
            <Link to={getDashboardPath(user.role)} className={primaryButton}>
              Open my portal <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <button type="button" onClick={handleSignOut} disabled={busy} className="min-h-11 w-full rounded-lg border border-[#CED7E2] px-4 text-sm font-semibold text-[#172B43] hover:bg-[#F5F7FA] disabled:opacity-60">
              {busy ? 'Signing out…' : 'Sign out to switch accounts'}
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="login-email" className="text-sm font-semibold text-[#172B43]">Email address</label>
                <input id="login-email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className={input} />
              </div>
              <div>
                <label htmlFor="login-password" className="text-sm font-semibold text-[#172B43]">Password</label>
                <input id="login-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className={input} />
              </div>
              <button type="submit" disabled={busy} className={primaryButton}>
                {busy ? 'Signing in…' : 'Sign in'} <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-5 text-sm text-[#526176]">
              New to the marketplace?{' '}
              <Link to="/register" className="font-semibold text-[#2457C5] hover:underline">Create an account</Link>
            </p>

            {showDemo && (
              <details className="mt-6 border-t border-[#E5EAF0] pt-4">
                <summary className="cursor-pointer text-sm font-semibold text-[#172B43]">Try a demo account</summary>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DEMO_PORTALS.map(({ role, label }) => (
                    <button key={role} type="button" disabled={busy} onClick={() => handleDemo(role)} className="min-h-11 rounded-lg border border-[#CED7E2] px-3 text-sm font-medium text-[#172B43] hover:bg-[#F5F7FA] disabled:opacity-60">
                      {label}
                    </button>
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
};

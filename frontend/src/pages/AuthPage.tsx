import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AlertCircle, ArrowLeft, KeyRound, ShieldCheck, UserPlus, Zap } from 'lucide-react'
import { ResqLogo } from '../components/ResqLogo'
import type { AuthSession, UserRole } from '../types/dispatch'

interface AuthPageProps {
  apiBaseUrl: string
  onAuthSuccess: (session: AuthSession) => void
}

export function AuthPage({ apiBaseUrl, onAuthSuccess }: AuthPageProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTarget = searchParams.get('next') || '/dashboard'

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('commander@resq-ai.odisha.gov.in')
  const [password, setPassword] = useState('chakravyuh-2026')
  const [role, setRole] = useState<UserRole>('dispatcher')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const performAuth = async (
    endpoint: 'login' | 'register',
    payload: { email: string; password: string; name?: string; role: UserRole }
  ) => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch(`${apiBaseUrl}/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        throw new Error(`Authentication failed (${res.status})`)
      }
      const data: AuthSession = await res.json()
      localStorage.setItem('resq_auth_session', JSON.stringify(data))
      onAuthSuccess(data)
      navigate(redirectTarget, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate with backend')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void performAuth(mode, {
      email: email.trim() || 'commander@resq-ai.odisha.gov.in',
      password: password || 'demo',
      name: mode === 'register' ? name.trim() || undefined : undefined,
      role,
    })
  }

  const handleOneClickDemo = () => {
    void performAuth('login', {
      email: 'dispatcher@resq-ai.odisha.gov.in',
      password: 'demo-dispatcher',
      name: 'Command Dispatcher',
      role: 'dispatcher',
    })
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <ResqLogo size="md" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Overview
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-md shadow-[0_0_35px_rgba(16,185,129,0.12)]">
          {/* One-Click Demo CTA */}
          <button
            type="button"
            onClick={handleOneClickDemo}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-[0_0_22px_rgba(16,185,129,0.3)] transition hover:brightness-110 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            One-Click Demo Login (Command Dispatcher)
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-500">
            <div className="h-px flex-1 bg-slate-800" />
            <span>Or Sign In With Role</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          {/* Mode Tabs */}
          <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-slate-800 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Inspector A. Mohanty"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Operational Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="dispatcher">Command Dispatcher (Full Tactical Access)</option>
                <option value="responder">Field Responder (Fleet &amp; Route View)</option>
                <option value="citizen">Citizen Reporter (SOS &amp; Guidance)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In to Command Grid'
                  : 'Create Tactical Session'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

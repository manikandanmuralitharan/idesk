import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { loginSchema, type LoginInput } from '@idesk/shared';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Headset,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLoginMutation } from '../hooks/useAuth';

const ROLE_PREVIEWS = [
  {
    key: 'Employee',
    title: 'Employee',
    email: 'employee@example.com',
    pass: 'Employee@12345',
    icon: Users,
    summary: 'Submit hardware, software, or access requests and chat with support.',
  },
  {
    key: 'Support',
    title: 'Support Agent',
    email: 'support@example.com',
    pass: 'Support@12345',
    icon: Headset,
    summary: 'Work assigned tickets, transition status, and attach diagnostics.',
  },
  {
    key: 'Admin',
    title: 'Administrator',
    email: 'admin@example.com',
    pass: 'Admin@12345',
    icon: UserCheck,
    summary: 'Assign agents, manage users & roles, and verify PQC audit trails.',
  },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const selectDemoRole = (role: (typeof ROLE_PREVIEWS)[number]) => {
    setSelectedRole(role.key);
    setValue('email', role.email, { shouldValidate: true });
    setValue('password', role.pass, { shouldValidate: true });
  };

  const onSubmit = async (values: LoginInput) => {
    try {
      await loginMutation.mutateAsync(values);
      navigate('/requests', { replace: true });
    } catch {
      // Error surfaced via loginMutation.error
    }
  };

  const apiError =
    loginMutation.error instanceof ApiError
      ? loginMutation.error.message
      : loginMutation.error
        ? 'Authentication failed. Please check your credentials.'
        : null;

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-10 text-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-sm font-semibold uppercase tracking-wider">
            iDesk Service Tracker
          </span>
        </div>

        <div className="max-w-md space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Internal IT &amp; Facility Operations, Unified.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Select a role below to preview its workspace or enter your
              credentials to sign in.
            </p>
          </div>

          <div className="space-y-2.5">
            {ROLE_PREVIEWS.map((role) => {
              const Icon = role.icon;
              const active = selectedRole === role.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => selectDemoRole(role)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-lg border p-3.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
                    active
                      ? 'border-emerald-400/70 bg-white/10 shadow-sm'
                      : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/[0.08]',
                  )}
                >
                  <div
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                      active
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/10 text-slate-300',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">
                        {role.title}
                      </span>
                      {active && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      {role.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-400">
          iDesk Enterprise Service Desk
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-sm">
          <div className="mb-6 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground lg:hidden">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Sign in to your account
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter your corporate credentials to continue.
            </p>
          </div>

          {apiError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  className="pl-9 transition-shadow"
                  {...register('email', {
                    onChange: () => setSelectedRole(null),
                  })}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9 pr-9 transition-shadow"
                  {...register('password', {
                    onChange: () => setSelectedRole(null),
                  })}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-muted-foreground transition-colors hover:text-foreground focus:outline-none cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full transition-transform active:scale-[0.99]"
              disabled={isSubmitting || loginMutation.isPending}
            >
              {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <span>Demo:</span>
            {ROLE_PREVIEWS.map((role) => {
              const active = selectedRole === role.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => selectDemoRole(role)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-foreground/80 hover:bg-secondary/80 hover:text-foreground',
                  )}
                >
                  {role.key}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

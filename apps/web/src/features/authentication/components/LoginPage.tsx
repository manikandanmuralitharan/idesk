import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { loginSchema, type LoginInput } from '@idesk/shared';
import {
  Eye,
  EyeOff,
  Headset,
  Loader2,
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

const ROLES = [
  {
    key: 'Employee',
    email: 'employee@example.com',
    pass: 'Employee@12345',
    icon: Users,
    tagline: 'Create requests & track live updates.',
    stepIndex: 0,
  },
  {
    key: 'Support',
    email: 'support@example.com',
    pass: 'Support@12345',
    icon: Headset,
    tagline: 'Resolve assigned tickets with chat & notes.',
    stepIndex: 1,
  },
  {
    key: 'Admin',
    email: 'admin@example.com',
    pass: 'Admin@12345',
    icon: UserCheck,
    tagline: 'Assign agents, manage users & audit logs.',
    stepIndex: 2,
  },
] as const;

const WORKFLOW_STEPS = ['Open', 'In Progress', 'Resolved'] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('Employee');
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(
    null,
  );

  const activeRole =
    ROLES.find((r) => r.key === selectedRole) ?? ROLES[0];

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: { email: '', password: '' },
  });

  const selectDemoRole = (role: (typeof ROLES)[number]) => {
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
      <div className="relative hidden overflow-hidden bg-slate-900 p-10 text-slate-100 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl transition-transform duration-700 ease-out',
            activeRole.stepIndex === 1 && 'translate-x-6 translate-y-12 scale-110',
            activeRole.stepIndex === 2 && '-translate-x-10 translate-y-24 scale-125',
            focusedField === 'password' && 'bg-sky-500/15',
          )}
        />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-transform duration-300 hover:scale-105">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-sm font-semibold uppercase tracking-wider">
            iDesk
          </span>
        </div>

        <div className="relative max-w-md space-y-6 animate-fade-slide-up">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Service Operations, Simplified.
            </h2>
            <p className="text-sm text-slate-400">
              Submit, assign, and resolve internal requests.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = activeRole.key === role.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  onMouseEnter={() => setSelectedRole(role.key)}
                  onClick={() => selectDemoRole(role)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
                    isSelected
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200 shadow-xs scale-[1.03]'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {role.key}
                </button>
              );
            })}
          </div>

          <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xs transition-all duration-300">
            <p
              key={activeRole.key}
              className="text-xs text-slate-200 animate-fade-slide-up"
            >
              {activeRole.tagline}
            </p>

            <div className="flex items-center gap-2 pt-1">
              {WORKFLOW_STEPS.map((step, idx) => {
                const reached = idx <= activeRole.stepIndex;
                return (
                  <div key={step} className="flex flex-1 items-center gap-2">
                    <div className="flex-1 space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500 ease-out',
                            reached ? 'w-full bg-emerald-400' : 'w-0 bg-emerald-400',
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          'block text-[10px] transition-colors duration-300',
                          reached ? 'text-emerald-300' : 'text-slate-500',
                        )}
                      >
                        {step}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          iDesk Enterprise Service Desk
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-sm animate-fade-slide-up">
          <div className="mb-6 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground lg:hidden">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Sign in
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter your credentials to continue.
            </p>
          </div>

          {apiError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 animate-fade-slide-up"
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
                <Mail
                  className={cn(
                    'pointer-events-none absolute left-3 top-2.5 h-4 w-4 transition-colors duration-200',
                    focusedField === 'email'
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                  )}
                />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  className="pl-9 transition-all duration-200"
                  onFocus={() => setFocusedField('email')}
                  {...register('email', {
                    onBlur: () => setFocusedField(null),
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
                <Lock
                  className={cn(
                    'pointer-events-none absolute left-3 top-2.5 h-4 w-4 transition-colors duration-200',
                    focusedField === 'password'
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                  )}
                />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9 pr-9 transition-all duration-200"
                  onFocus={() => setFocusedField('password')}
                  {...register('password', {
                    onBlur: () => setFocusedField(null),
                  })}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-muted-foreground transition-transform duration-150 hover:scale-110 hover:text-foreground focus:outline-none cursor-pointer"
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
              className="w-full transition-all duration-150 active:scale-[0.98]"
              disabled={isSubmitting || loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <span>Demo:</span>
            {ROLES.map((role) => {
              const active = selectedRole === role.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => selectDemoRole(role)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 font-medium transition-all duration-200 cursor-pointer',
                    active
                      ? 'bg-primary text-primary-foreground shadow-2xs'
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

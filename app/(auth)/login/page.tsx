'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signInSchema, type SignInFormData } from '@/lib/validations/auth';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/journeys';
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
  });

  async function onSubmit(data: SignInFormData) {
    setIsLoading(true);
    try {
      const result = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        toast.error('Invalid email or password. Please try again.');
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setIsGoogleLoading(true);
    try {
      await signIn('google', { callbackUrl });
    } catch {
      toast.error('Google sign-in failed. Please try again.');
      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ── Left panel ── */}
      <div
        className="relative hidden lg:flex flex-col p-12 text-white overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #025E73 0%, #013d4d 40%, #011F26 100%)',
        }}
      >
        {/* Dot grid */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Glow blob top-right */}
        <div
          className="absolute -top-32 -right-32 size-96 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #4dd8f0 0%, transparent 70%)' }}
        />

        {/* Logo */}
        <div className="relative z-10">
          <Image
            src="/logos/prioris-horizontal-dark.svg"
            alt="Prioris"
            width={150}
            height={40}
            priority
          />
        </div>

        {/* Central decorative funnel */}
        <div className="relative z-10 flex flex-1 items-center justify-center">
          <FunnelDecoration />
        </div>

        {/* Testimonial */}
        <div className="relative z-10 pb-2">
          <blockquote className="space-y-4">
            <p className="text-xl font-semibold leading-snug text-white/90">
              &ldquo;We identified three critical drop-off points in our onboarding
              and increased activation by 34% in six weeks.&rdquo;
            </p>
            <footer className="flex items-center gap-3">
              <div className="size-9 shrink-0 rounded-full bg-white/15 ring-1 ring-white/20 flex items-center justify-center text-sm font-semibold">
                SR
              </div>
              <div>
                <p className="text-sm font-medium text-white">Sara Rodrigues</p>
                <p className="text-xs text-white/50">Head of Product, Lune</p>
              </div>
            </footer>
          </blockquote>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex items-center justify-center bg-background px-6 py-12 lg:px-16">
        <div className="w-full max-w-sm space-y-8">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-foreground">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to your Prioris account
            </p>
          </div>

          {/* Google */}
          <button
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
            className="flex w-full items-center justify-center gap-3 rounded-md border border-border bg-white px-4 py-2.5 text-base font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50"
          >
            {isGoogleLoading ? (
              <span className="size-4 animate-spin rounded-full border-2 border-border border-t-foreground" />
            ) : (
              <GoogleIcon className="size-4 shrink-0" />
            )}
            Continue with Google
          </button>

          {/* Divider */}
          <div className="relative flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="mx-4 text-xs text-muted-foreground">or continue with email</span>
            <div className="flex-1 border-t border-border" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                autoComplete="email"
                disabled={isLoading}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                disabled={isLoading}
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && (
                <span className="mr-2 size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              )}
              Sign in
            </Button>
          </form>

          {/* Footer */}
          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="font-medium text-primary hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Decorative funnel visualization ───────────────────────────────────────────

function FunnelDecoration() {
  const steps = [
    { label: 'Landing page', pct: 100, width: '100%', opacity: 1,    delay: '0.3s' },
    { label: 'Sign up',      pct: 62,  width: '70%',  opacity: 0.85, delay: '0.6s' },
    { label: 'Onboarding',   pct: 38,  width: '48%',  opacity: 0.7,  delay: '0.9s' },
    { label: 'Activation',   pct: 21,  width: '30%',  opacity: 0.55, delay: '1.2s' },
  ];

  return (
    <div className="w-full max-w-xs space-y-2">
      <style>{`
        @keyframes bar-grow {
          from { width: 0%; opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes pill-fade {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .bar-animate {
          animation: bar-grow 0.9s cubic-bezier(0.4, 0, 0.2, 1) both;
        }
        .pill-animate {
          animation: pill-fade 0.5s ease-out both 1.6s;
        }
      `}</style>

      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-white/40">
        Funnel analysis
      </p>
      {steps.map((step) => (
        <div key={step.label} className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/60">{step.label}</span>
            <span className="text-xs font-semibold text-white/80">{step.pct}%</span>
          </div>
          <div className="h-7 w-full overflow-hidden rounded-md bg-white/5">
            <div
              className="bar-animate h-full rounded-md"
              style={{
                width: step.width,
                background: `rgba(255,255,255,${step.opacity * 0.18})`,
                backdropFilter: 'blur(2px)',
                animationDelay: step.delay,
              }}
            />
          </div>
        </div>
      ))}

      {/* Insight pill */}
      <div className="pill-animate mt-6 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-warning/30 text-[10px] font-bold text-warning">
          !
        </span>
        <p className="text-xs text-white/70">
          <span className="font-semibold text-white">62% drop-off</span> at Sign up — highest friction point
        </p>
      </div>
    </div>
  );
}

// ── Google icon ────────────────────────────────────────────────────────────────

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

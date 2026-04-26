'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type SignupFormData = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  async function onSubmit(data: SignupFormData) {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error || 'Signup failed. Please try again.');
        return;
      }

      // Auto-sign in after successful signup
      const result = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        toast.success('Account created! Please sign in.');
        router.push('/login');
        return;
      }

      router.push('/onboarding');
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
      await signIn('google', { callbackUrl: '/onboarding' });
    } catch {
      toast.error('Google sign-in failed. Please try again.');
      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ── Left panel — visual ── */}
      <div
        className="relative hidden lg:flex flex-col p-12 text-white overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #025E73 0%, #013d4d 40%, #011F26 100%)' }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          className="absolute -top-32 -right-32 size-96 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #4dd8f0 0%, transparent 70%)' }}
        />

        {/* Keyframes */}
        <style>{`
          @keyframes float-slow { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
          @keyframes float-mid  { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-7px);  } }
          @keyframes float-fast { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-13px); } }
          @keyframes fade-in-up { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
          .float-slow { animation: float-slow 5s ease-in-out infinite; }
          .float-mid  { animation: float-mid  4s ease-in-out infinite 0.8s; }
          .float-fast { animation: float-fast 6s ease-in-out infinite 1.6s; }
          .fade-in-1  { animation: fade-in-up 0.6s ease-out both 0.2s; }
          .fade-in-2  { animation: fade-in-up 0.6s ease-out both 0.5s; }
          .fade-in-3  { animation: fade-in-up 0.6s ease-out both 0.8s; }
        `}</style>

        <div className="relative z-10">
          <Image
            src="/logos/prioris-horizontal-dark.svg"
            alt="Prioris"
            width={150}
            height={40}
            priority
          />
        </div>

        {/* Animated cards */}
        <div className="relative z-10 flex flex-1 items-center justify-center">
          <div className="relative w-72 h-64">
            {/* Card 1 — conversion rate */}
            <div className="float-slow fade-in-1 absolute left-0 top-0 w-52 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs font-medium text-white/50 mb-2">Onboarding funnel</p>
              <div className="space-y-1.5">
                {[
                  { label: 'Visit', w: '100%', val: '100%' },
                  { label: 'Sign up', w: '64%', val: '64%' },
                  { label: 'Activate', w: '38%', val: '38%' },
                ].map((r) => (
                  <div key={r.label} className="flex items-center gap-2">
                    <span className="w-12 text-xs text-white/40 shrink-0">{r.label}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full bg-white/50" style={{ width: r.w }} />
                    </div>
                    <span className="text-xs font-semibold text-white/70 w-8 text-right">{r.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2 — benchmark */}
            <div className="float-mid fade-in-2 absolute right-0 top-16 w-44 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs font-medium text-white/50 mb-3">vs. Industry</p>
              <div className="flex items-end gap-1 h-10">
                {[40, 55, 38, 62, 48, 70, 58].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-sm"
                    style={{
                      height: `${h}%`,
                      background: i === 5 ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.2)',
                    }}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-white/50">
                <span className="font-semibold text-white">Top 15%</span> of segment
              </p>
            </div>

            {/* Card 3 — insight pill */}
            <div className="float-fast fade-in-3 absolute bottom-0 left-4 w-56 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-warning/30 text-[10px] font-bold text-warning">!</span>
                <p className="text-xs text-white/70 leading-relaxed">
                  <span className="font-semibold text-white">P0 friction</span> at password step — 41% of users drop off here
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Feature list */}
        <div className="relative z-10 space-y-4 pb-2">
          <p className="text-lg font-semibold text-white/90">
            Turn your funnel into a competitive advantage
          </p>
          <ul className="space-y-2.5">
            {[
              'AI analysis of every friction point in your user journey',
              'Benchmark against industry peers in your segment',
              'Prioritised recommendations with impact estimates',
            ].map((item, i) => (
              <li key={item} className={`flex items-start gap-3 text-sm text-white/70 fade-in-${i + 1}`}>
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <svg viewBox="0 0 12 12" className="size-3 fill-white" aria-hidden="true">
                    <path d="M10.28 2.28L3.989 8.575 1.695 6.28A1 1 0 00.28 7.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 2.28z" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex items-center justify-center px-6 py-12 lg:px-16">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-foreground">Create your account</h1>
            <p className="text-sm text-muted-foreground">
              Free to start. No credit card required.
            </p>
          </div>

          {/* Google */}
          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
          >
            {isGoogleLoading ? (
              <span className="size-4 animate-spin rounded-full border-2 border-border border-t-foreground mr-2" />
            ) : (
              <GoogleIcon className="mr-2 size-4" />
            )}
            Continue with Google
          </Button>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-border" />
            <span className="mx-4 text-xs text-muted-foreground">or continue with email</span>
            <div className="flex-1 border-t border-border" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Sara Rodrigues"
                autoComplete="name"
                disabled={isLoading}
                {...register('name')}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                type="email"
                placeholder="sara@company.com"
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
                placeholder="At least 8 characters"
                autoComplete="new-password"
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
              Create account
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            By creating an account, you agree to our{' '}
            <span className="underline cursor-default">Terms of Service</span> and{' '}
            <span className="underline cursor-default">Privacy Policy</span>.
          </p>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

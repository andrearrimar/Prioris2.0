'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { companySchema, type CompanyFormData } from '@/lib/validations/auth';
import { cn } from '@/lib/utils';

// ─── Step definitions ──────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: 'Your company', description: 'Tell us about your organisation' },
  { id: 2, label: 'Your market', description: 'Industry, size, and geography' },
  { id: 3, label: "You're set", description: 'Ready to start analysing' },
];

// ─── Options ──────────────────────────────────────────────────────────────────

const INDUSTRIES = [
  { value: 'saas', label: 'SaaS / Software' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'fintech', label: 'Fintech' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'media', label: 'Media & Content' },
  { value: 'healthtech', label: 'Healthtech' },
  { value: 'edtech', label: 'EdTech' },
  { value: 'gaming', label: 'Gaming' },
  { value: 'other', label: 'Other' },
];

const COMPANY_SIZES = [
  { value: '1-10', label: '1–10 employees' },
  { value: '11-50', label: '11–50 employees' },
  { value: '51-200', label: '51–200 employees' },
  { value: '201-500', label: '201–500 employees' },
  { value: '500+', label: '500+ employees' },
];

const GEOGRAPHIES = [
  { value: 'north_america', label: 'North America' },
  { value: 'europe', label: 'Europe' },
  { value: 'latam', label: 'Latin America' },
  { value: 'apac', label: 'Asia Pacific' },
  { value: 'mena', label: 'Middle East & Africa' },
  { value: 'global', label: 'Global' },
];

// ─── Step indicator ────────────────────────────────────────────────────────────

function StepIndicator({
  steps,
  currentStep,
}: {
  steps: typeof STEPS;
  currentStep: number;
}) {
  return (
    <nav aria-label="Onboarding progress">
      <ol className="space-y-2">
        {steps.map((step) => {
          const isDone = currentStep > step.id;
          const isActive = currentStep === step.id;

          return (
            <li key={step.id} className="flex items-start gap-3">
              {/* Step circle */}
              <div
                className={cn(
                  'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                  isDone && 'border-primary bg-primary text-white',
                  isActive && 'border-primary bg-white text-primary',
                  !isDone && !isActive && 'border-border bg-white text-muted-foreground'
                )}
              >
                {isDone ? <Check className="size-3.5" strokeWidth={3} /> : step.id}
              </div>

              {/* Label */}
              <div className="pb-4">
                <p
                  className={cn(
                    'text-sm font-medium leading-none',
                    isActive ? 'text-foreground' : isDone ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {step.label}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{step.description}</p>
              </div>

              {/* Connector line (not on last) */}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: '',
      industry: '',
      companySize: '',
      geography: '',
    },
  });

  const watchedIndustry = watch('industry');
  const watchedCompanySize = watch('companySize');
  const watchedGeography = watch('geography');

  async function handleNextStep() {
    if (currentStep === 1) {
      const valid = await trigger('name');
      if (valid) setCurrentStep(2);
    } else if (currentStep === 2) {
      const valid = await trigger(['industry', 'companySize', 'geography']);
      if (valid) setCurrentStep(3);
    }
  }

  async function onSubmit(data: CompanyFormData) {
    setIsLoading(true);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error || 'Setup failed. Please try again.');
        setCurrentStep(1);
        return;
      }

      toast.success('Your workspace is ready!');
      window.location.href = '/journeys';
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[280px_1fr]">
      {/* ── Left panel — step list ── */}
      <div className="hidden lg:flex flex-col border-r border-border bg-card px-8 py-12">
        <div className="mb-12">
          <Image
            src="/logos/prioris-horizontal-light.svg"
            alt="Prioris"
            width={150}
            height={40}
            priority
          />
        </div>

        <div className="flex-1">
          <p className="mb-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Setup
          </p>
          <StepIndicator steps={STEPS} currentStep={currentStep} />
        </div>

        <p className="text-xs text-muted-foreground">
          Takes about 2 minutes.
        </p>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex items-center justify-center px-6 py-12 lg:px-16 bg-background">
        <div className="w-full max-w-md">
          <form onSubmit={handleSubmit(onSubmit)}>
            {/* Step 1 — Company name */}
            {currentStep === 1 && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Step 1 of 3
                  </p>
                  <h1 className="text-2xl font-semibold text-foreground">What&apos;s your company?</h1>
                  <p className="text-sm text-muted-foreground">
                    This is how your workspace will be identified.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyName">Company name</Label>
                  <Input
                    id="companyName"
                    placeholder="Acme Corp"
                    autoFocus
                    {...register('name')}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name.message}</p>
                  )}
                </div>

                <Button type="button" className="w-full" onClick={handleNextStep}>
                  Continue
                </Button>
              </div>
            )}

            {/* Step 2 — Market context */}
            {currentStep === 2 && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Step 2 of 3
                  </p>
                  <h1 className="text-2xl font-semibold text-foreground">Tell us your market</h1>
                  <p className="text-sm text-muted-foreground">
                    Used to benchmark your funnels against peers in your segment.
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label>Industry</Label>
                    <Select
                      value={watchedIndustry}
                      onValueChange={(v) => setValue('industry', v, { shouldValidate: true })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select your industry" />
                      </SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.industry && (
                      <p className="text-xs text-destructive">{errors.industry.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Company size</Label>
                    <Select
                      value={watchedCompanySize}
                      onValueChange={(v) => setValue('companySize', v, { shouldValidate: true })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select company size" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPANY_SIZES.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.companySize && (
                      <p className="text-xs text-destructive">{errors.companySize.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Primary geography</Label>
                    <Select
                      value={watchedGeography}
                      onValueChange={(v) => setValue('geography', v, { shouldValidate: true })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select your main market" />
                      </SelectTrigger>
                      <SelectContent>
                        {GEOGRAPHIES.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.geography && (
                      <p className="text-xs text-destructive">{errors.geography.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                  >
                    Back
                  </Button>
                  <Button type="button" className="flex-1" onClick={handleNextStep}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3 — Confirmation */}
            {currentStep === 3 && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Step 3 of 3
                  </p>
                  <h1 className="text-2xl font-semibold text-foreground">You&apos;re all set</h1>
                  <p className="text-sm text-muted-foreground">
                    Your workspace is configured. Time to analyse your first journey.
                  </p>
                </div>

                {/* Summary card */}
                <div className="rounded-lg border border-border bg-card p-5 space-y-3">
                  <SummaryRow label="Company" value={watch('name')} />
                  <SummaryRow
                    label="Industry"
                    value={INDUSTRIES.find((i) => i.value === watchedIndustry)?.label ?? '—'}
                  />
                  <SummaryRow
                    label="Company size"
                    value={COMPANY_SIZES.find((s) => s.value === watchedCompanySize)?.label ?? '—'}
                  />
                  <SummaryRow
                    label="Geography"
                    value={GEOGRAPHIES.find((g) => g.value === watchedGeography)?.label ?? '—'}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    disabled={isLoading}
                  >
                    Back
                  </Button>
                  <Button type="submit" className="flex-1" disabled={isLoading}>
                    {isLoading && (
                      <span className="mr-2 size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    )}
                    Create workspace
                  </Button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

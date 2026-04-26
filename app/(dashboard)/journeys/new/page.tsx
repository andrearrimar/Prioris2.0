'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { Plus, Trash2, Upload, ChevronLeft, ImageIcon, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader, PageContent } from '@/components/layout/app-layout';
import { cn } from '@/lib/utils';

// ─── Schema ───────────────────────────────────────────────────────────────────

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters'),
  description: z.string().optional(),
  type: z.enum(['prototype', 'live']),
  subtype: z.enum(['onboarding', 'checkout', 'activation', 'retention', 'referral', 'upgrade', 'other']),
  platformType: z.enum(['mobile_app', 'mobile_web', 'tablet', 'desktop']),
  steps: z.array(z.object({
    name: z.string().min(1, 'Step name required'),
    screenshotUrl: z.string().min(1, 'Screenshot required'),
    conversionRate: z.string().optional(),
  })).min(1, 'Add at least one step'),
});

type FormData = z.infer<typeof schema>;

// ─── Constants ────────────────────────────────────────────────────────────────

const SUBTYPES = [
  { value: 'onboarding', label: 'Onboarding' },
  { value: 'checkout', label: 'Checkout' },
  { value: 'activation', label: 'Activation' },
  { value: 'retention', label: 'Retention' },
  { value: 'referral', label: 'Referral' },
  { value: 'upgrade', label: 'Upgrade' },
  { value: 'other', label: 'Other' },
];

const PLATFORMS = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'mobile_app', label: 'Mobile App' },
  { value: 'mobile_web', label: 'Mobile Web' },
  { value: 'tablet', label: 'Tablet' },
];

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function NewJourneyPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const { register, control, handleSubmit, watch, setValue, trigger, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'live',
      subtype: 'onboarding',
      platformType: 'desktop',
      steps: [{ name: 'Step 1', screenshotUrl: '', conversionRate: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'steps' });
  const journeyType = watch('type');
  const subtype = watch('subtype');
  const platformType = watch('platformType');

  async function goToStep2() {
    const valid = await trigger(['name', 'type', 'subtype', 'platformType']);
    if (valid) setStep(2);
  }

  async function uploadScreenshot(file: File, index: number) {
    setUploadingIndex(index);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Upload failed');
        return;
      }
      setValue(`steps.${index}.screenshotUrl`, json.url);
    } catch {
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploadingIndex(null);
    }
  }

  async function onSubmit(data: FormData) {
    setIsSubmitting(true);
    try {
      // 1. Create journey
      const journeyRes = await fetch('/api/journeys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          description: data.description || undefined,
          type: data.type,
          subtype: data.subtype,
          platformType: data.platformType,
        }),
      });
      const journeyJson = await journeyRes.json();
      if (!journeyRes.ok) {
        toast.error(journeyJson.error || 'Failed to create journey');
        return;
      }

      const journeyId: string = journeyJson.data.id;

      // 2. Save steps
      const stepsRes = await fetch(`/api/journeys/${journeyId}/steps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          steps: data.steps.map((s, i) => ({
            name: s.name,
            stepOrder: i + 1,
            screenshotUrl: s.screenshotUrl || undefined,
            conversionRate: s.conversionRate ? parseFloat(s.conversionRate) : undefined,
          })),
        }),
      });
      if (!stepsRes.ok) {
        toast.error('Failed to save steps');
        return;
      }

      toast.success('Journey created!');
      router.push(`/journeys/${journeyId}`);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New journey"
        description="Define the flow you want to analyse."
        actions={
          step === 2 && (
            <Button variant="outline" onClick={() => setStep(1)}>
              <ChevronLeft className="mr-1 size-4" />
              Back
            </Button>
          )
        }
      />

      <PageContent className="max-w-2xl">
        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-8">
          {(['Details', 'Steps'] as const).map((label, i) => {
            const n = i + 1;
            const active = step === n;
            const done = step > n;
            return (
              <div key={label} className="flex items-center gap-2">
                <div className={cn(
                  'flex size-6 items-center justify-center rounded-full text-xs font-semibold border-2',
                  active && 'border-primary bg-primary text-white',
                  done && 'border-primary bg-primary text-white',
                  !active && !done && 'border-border text-muted-foreground'
                )}>
                  {n}
                </div>
                <span className={cn('text-sm font-medium', active ? 'text-foreground' : 'text-muted-foreground')}>
                  {label}
                </span>
                {i < 1 && <div className="w-8 h-px bg-border mx-1" />}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* ── Step 1: Details ── */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Journey name</Label>
                <Input id="name" placeholder="e.g. User Onboarding Flow" {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input id="description" placeholder="Brief context about this flow" {...register('description')} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={journeyType} onValueChange={(v) => setValue('type', v as 'prototype' | 'live')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="live">Live product</SelectItem>
                      <SelectItem value="prototype">Prototype</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Platform</Label>
                  <Select value={platformType} onValueChange={(v) => setValue('platformType', v as FormData['platformType'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Journey type</Label>
                <Select value={subtype} onValueChange={(v) => setValue('subtype', v as FormData['subtype'])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBTYPES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button type="button" className="w-full" onClick={goToStep2}>
                Continue to steps
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </div>
          )}

          {/* ── Step 2: Steps ── */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Add each screen in order.
                {journeyType === 'live' && ' Add conversion rates to enable benchmark comparison.'}
              </p>

              <div className="space-y-3">
                {fields.map((field, index) => (
                  <StepRow
                    key={field.id}
                    index={index}
                    register={register}
                    errors={errors}
                    screenshotUrl={watch(`steps.${index}.screenshotUrl`)}
                    isLive={journeyType === 'live'}
                    isUploading={uploadingIndex === index}
                    onUpload={(file) => uploadScreenshot(file, index)}
                    onRemove={fields.length > 1 ? () => remove(index) : undefined}
                  />
                ))}
              </div>

              {fields.length < 20 && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => append({ name: `Step ${fields.length + 1}`, screenshotUrl: '', conversionRate: '' })}
                >
                  <Plus className="size-4" />
                  Add step
                </Button>
              )}

              {errors.steps?.root && (
                <p className="text-xs text-destructive">{errors.steps.root.message}</p>
              )}

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Create journey
              </Button>
            </div>
          )}
        </form>
      </PageContent>
    </>
  );
}

// ─── Step row ──────────────────────────────────────────────────────────────────

function StepRow({
  index,
  register,
  errors,
  screenshotUrl,
  isLive,
  isUploading,
  onUpload,
  onRemove,
}: {
  index: number;
  register: ReturnType<typeof useForm<FormData>>['register'];
  errors: ReturnType<typeof useForm<FormData>>['formState']['errors'];
  screenshotUrl?: string;
  isLive: boolean;
  isUploading: boolean;
  onUpload: (file: File) => void;
  onRemove?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-3">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
          {index + 1}
        </span>
        <Input
          placeholder={`Step ${index + 1} name`}
          className="flex-1"
          {...register(`steps.${index}.name`)}
        />
        {onRemove && (
          <Button type="button" variant="ghost" size="icon" onClick={onRemove} className="shrink-0 text-muted-foreground hover:text-destructive">
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      {errors.steps?.[index]?.name && (
        <p className="text-xs text-destructive pl-9">{errors.steps[index]?.name?.message}</p>
      )}

      <div className="flex items-center gap-3 pl-9">
        {/* Screenshot */}
        <div
          className={cn(
            'flex flex-1 items-center gap-2 rounded-md border border-dashed border-border px-3 py-2 cursor-pointer transition-colors hover:bg-muted',
            screenshotUrl && 'border-success/40 bg-success/5'
          )}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
            }}
          />
          {isUploading ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
          ) : screenshotUrl ? (
            <ImageIcon className="size-4 shrink-0 text-success" />
          ) : (
            <Upload className="size-4 shrink-0 text-muted-foreground" />
          )}
          <span className={cn('text-xs truncate', screenshotUrl ? 'text-success' : 'text-muted-foreground')}>
            {isUploading ? 'Uploading...' : screenshotUrl ? 'Screenshot uploaded' : 'Upload screenshot'}
          </span>
        </div>

        {/* Conversion rate (live only) */}
        {isLive && (
          <div className="flex items-center gap-1.5 w-28 shrink-0">
            <Input
              type="number"
              min="0"
              max="100"
              step="0.1"
              placeholder="100"
              className="text-right"
              {...register(`steps.${index}.conversionRate`)}
            />
            <span className="text-sm text-muted-foreground shrink-0">%</span>
          </div>
        )}
      </div>

      {errors.steps?.[index]?.screenshotUrl && (
        <p className="text-xs text-destructive pl-9">{errors.steps[index]?.screenshotUrl?.message}</p>
      )}
    </div>
  );
}

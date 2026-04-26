'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus, LayoutGrid, Clock, CheckCircle2, XCircle, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader, PageContent } from '@/components/layout/app-layout';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Journey {
  id: string;
  name: string;
  description: string | null;
  type: 'prototype' | 'live';
  subtype: string;
  platformType: string;
  status: 'draft' | 'analyzing' | 'completed' | 'failed';
  stepCount: number;
  createdAt: string;
  updatedAt: string;
  globalScore: number | null;
  criticalCount: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  draft:     { label: 'Draft',      variant: 'default'     as const, icon: Clock },
  analyzing: { label: 'Analysing',  variant: 'stable'      as const, icon: Loader2 },
  completed: { label: 'Completed',  variant: 'success'     as const, icon: CheckCircle2 },
  failed:    { label: 'Failed',     variant: 'destructive' as const, icon: XCircle },
};

const SUBTYPE_LABELS: Record<string, string> = {
  onboarding: 'Onboarding', checkout: 'Checkout', activation: 'Activation',
  retention: 'Retention', referral: 'Referral', upgrade: 'Upgrade', other: 'Other',
};

const PLATFORM_LABELS: Record<string, string> = {
  mobile_app: 'Mobile App', mobile_web: 'Mobile Web', tablet: 'Tablet', desktop: 'Desktop',
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function JourneysPage() {
  const { data, isLoading, isError, refetch } = useQuery<{ data: Journey[] }>({
    queryKey: ['journeys'],
    queryFn: () => fetch('/api/journeys').then((r) => r.json()),
  });

  const journeys = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Journeys"
        description="Analyse user flows and identify friction points."
        actions={
          <Button asChild>
            <Link href="/journeys/new">
              <Plus className="size-4" />
              New journey
            </Link>
          </Button>
        }
      />

      <PageContent>
        {isLoading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <XCircle className="size-8 text-destructive" />
            <div className="text-center space-y-1">
              <p className="text-sm font-medium text-foreground">Failed to load journeys</p>
              <p className="text-sm text-muted-foreground">Something went wrong. Try again.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-2 size-3.5" />
              Retry
            </Button>
          </div>
        )}

        {!isLoading && !isError && journeys.length === 0 && (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card gap-4 p-12">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <LayoutGrid className="size-5 text-muted-foreground" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-medium text-foreground">No journeys yet</p>
              <p className="text-sm text-muted-foreground">Create your first journey to start analysing friction points.</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/journeys/new">
                <Plus className="size-4" />
                New journey
              </Link>
            </Button>
          </div>
        )}

        {!isLoading && !isError && journeys.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {journeys.map((journey) => (
              <JourneyCard key={journey.id} journey={journey} />
            ))}
          </div>
        )}
      </PageContent>
    </>
  );
}

// ─── Score helpers ─────────────────────────────────────────────────────────────

function scoreColor(score: number) {
  if (score >= 70) return 'text-success';
  if (score >= 50) return 'text-warning-foreground';
  return 'text-destructive';
}

function scoreBg(score: number) {
  if (score >= 70) return 'bg-success';
  if (score >= 50) return 'bg-warning';
  return 'bg-destructive';
}

// ─── Journey card ──────────────────────────────────────────────────────────────

function JourneyCard({ journey }: { journey: Journey }) {
  const status = STATUS_CONFIG[journey.status];
  const StatusIcon = status.icon;
  const isCompleted = journey.status === 'completed' && journey.globalScore !== null;

  return (
    <Link href={`/journeys/${journey.id}`}>
      <Card className={cn(
        'group transition-shadow hover:shadow-md',
        'flex flex-col cursor-pointer overflow-hidden'
      )}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-4">
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground truncate group-hover:text-primary transition-colors">
              {journey.name}
            </p>
            {journey.description && (
              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{journey.description}</p>
            )}
          </div>
          <Badge variant={status.variant} className="shrink-0 flex items-center gap-1">
            <StatusIcon className={cn('size-3', journey.status === 'analyzing' && 'animate-spin')} />
            {status.label}
          </Badge>
        </div>

        {/* Score strip — only for completed journeys with results */}
        {isCompleted && journey.globalScore !== null && (
          <div className="mx-6 mb-4 rounded-lg bg-muted/50 border border-border px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              {/* UX Score */}
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">UX Score</span>
                <div className="flex items-end gap-1.5">
                  <span className={cn('text-2xl font-bold leading-none', scoreColor(journey.globalScore))}>
                    {journey.globalScore}
                  </span>
                  <span className="text-xs text-muted-foreground mb-0.5">/100</span>
                </div>
                <div className="mt-1.5 h-1 w-16 rounded-full bg-border overflow-hidden">
                  <div
                    className={cn('h-full rounded-full', scoreBg(journey.globalScore))}
                    style={{ width: `${journey.globalScore}%` }}
                  />
                </div>
              </div>

              {/* Divider */}
              <div className="w-px h-10 bg-border" />

              {/* Critical issues */}
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">Critical issues</span>
                <div className="flex items-center gap-1.5">
                  {journey.criticalCount > 0 && (
                    <AlertTriangle className="size-3.5 text-destructive" />
                  )}
                  <span className={cn(
                    'text-2xl font-bold leading-none',
                    journey.criticalCount > 0 ? 'text-destructive' : 'text-success'
                  )}>
                    {journey.criticalCount}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground mt-1.5">
                  {journey.criticalCount === 0 ? 'None found' : 'need attention'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Meta */}
        <div className="flex items-center gap-2 flex-wrap px-6 pb-4">
          <Badge variant="default">{SUBTYPE_LABELS[journey.subtype] ?? journey.subtype}</Badge>
          <Badge variant="default">{PLATFORM_LABELS[journey.platformType] ?? journey.platformType}</Badge>
          <Badge variant="default" className="capitalize">{journey.type}</Badge>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border px-6 py-3">
          <span>{journey.stepCount} {journey.stepCount === 1 ? 'step' : 'steps'}</span>
          <span>{timeAgo(journey.updatedAt)}</span>
        </div>
      </Card>
    </Link>
  );
}

'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ChevronLeft, Sparkles, Loader2, AlertTriangle, CheckCircle2,
  XCircle, BarChart2, Target, ChevronDown, ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader, PageContent } from '@/components/layout/app-layout';
import { cn } from '@/lib/utils';
import type { FrictionPoint, Recommendation, HeuristicScores } from '@/lib/ai/claude';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Step {
  id: string;
  name: string;
  stepOrder: number;
  screenshotUrl: string | null;
  conversionRate: string | null;
}

interface Analysis {
  id: string;
  summary: string | null;
  globalScore: number | null;
  frictionPoints: FrictionPoint[];
  recommendations: Recommendation[];
  benchmarkData: {
    overall: { percentiles: { p25: number; p50: number; p75: number; p90: number } };
    steps: Array<{ step: number; stepLabel: string; percentiles: { p50: number } }>;
    heuristicScores?: HeuristicScores;
  } | null;
  analyzedAt: string;
  errorMessage: string | null;
}

interface Journey {
  id: string;
  name: string;
  description: string | null;
  type: 'prototype' | 'live';
  subtype: string;
  status: 'draft' | 'analyzing' | 'completed' | 'failed';
  steps: Step[];
  analysis: Analysis | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

const SEVERITY_CONFIG = {
  critical: { label: 'Critical', variant: 'destructive' as const, borderLeft: 'border-l-destructive' },
  high:     { label: 'High',     variant: 'warning'     as const, borderLeft: 'border-l-warning' },
  medium:   { label: 'Medium',   variant: 'default'     as const, borderLeft: 'border-l-border' },
  low:      { label: 'Low',      variant: 'default'     as const, borderLeft: 'border-l-border' },
};

const PRIORITY_CONFIG = {
  p0: { label: 'P0', className: 'bg-destructive/10 text-destructive border-destructive/20' },
  p1: { label: 'P1', className: 'bg-warning/15 text-warning-foreground border-warning/25' },
  p2: { label: 'P2', className: 'bg-muted text-muted-foreground border-border' },
};

const EFFORT_LABELS = { low: 'Low effort', medium: 'Medium effort', high: 'High effort' };

const HEURISTIC_LABELS: Record<keyof HeuristicScores, string> = {
  visibilityStatus:      'Visibility of system status',
  matchRealWorld:        'Match with real world',
  userControl:           'User control & freedom',
  consistency:           'Consistency & standards',
  errorPrevention:       'Error prevention',
  recognitionRecall:     'Recognition over recall',
  flexibilityEfficiency: 'Flexibility & efficiency',
  aestheticDesign:       'Aesthetic design',
  errorRecovery:         'Error recovery',
  helpDocumentation:     'Help & documentation',
};

function formatCategory(cat: string) {
  return cat.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}

function scoreColor(score: number) {
  if (score >= 70) return 'text-success';
  if (score >= 50) return 'text-warning-foreground';
  return 'text-destructive';
}

function getBenchmarkPosition(
  score: number | null,
  overall?: { percentiles: { p25: number; p50: number; p75: number; p90: number } }
) {
  if (score === null || !overall) return { label: '—', tier: 'Top 25%', color: 'text-muted-foreground' };
  const p = overall.percentiles;
  if (score >= p.p75) return { label: 'Above average', tier: 'Top 25%',    color: 'text-success' };
  if (score >= p.p50) return { label: 'On par',        tier: 'Top 50%',    color: 'text-success' };
  if (score >= p.p25) return { label: 'Below average', tier: 'Bottom 50%', color: 'text-warning-foreground' };
  return                     { label: 'Bottom quartile', tier: 'Bottom 25%', color: 'text-destructive' };
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function JourneyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [heuristicsOpen, setHeuristicsOpen] = useState(false);

  const { data, isLoading, isError } = useQuery<{ data: Journey }>({
    queryKey: ['journey', id],
    queryFn: () => fetch(`/api/journeys/${id}`).then((r) => r.json()),
    refetchInterval: (query) => {
      const status = query.state.data?.data?.status;
      return status === 'analyzing' ? 3000 : false;
    },
  });

  const journey = data?.data;

  const { mutate: triggerAnalysis, isPending: isAnalysing } = useMutation({
    mutationFn: () =>
      fetch(`/api/journeys/${id}/analyze`, { method: 'POST' }).then((r) => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return; }
      toast.success('Analysis started!');
      queryClient.invalidateQueries({ queryKey: ['journey', id] });
      queryClient.invalidateQueries({ queryKey: ['journeys'] });
    },
    onError: () => toast.error('Failed to start analysis. Please try again.'),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !journey) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <XCircle className="size-8 text-destructive" />
        <p className="text-sm text-muted-foreground">Journey not found.</p>
        <Button variant="outline" asChild><Link href="/journeys">Back to journeys</Link></Button>
      </div>
    );
  }

  const canAnalyse = journey.status !== 'analyzing' && journey.steps.some((s) => s.screenshotUrl);
  const hasResults = journey.status === 'completed' && journey.analysis;

  const sortedFriction = hasResults && journey.analysis
    ? [...journey.analysis.frictionPoints].sort(
        (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
      )
    : [];

  const criticalCount = sortedFriction.filter(
    (fp) => fp.severity === 'critical' || fp.severity === 'high'
  ).length;

  const p0Count = journey.analysis?.recommendations.filter((r) => r.priority === 'p0').length ?? 0;

  const benchPos = getBenchmarkPosition(
    journey.analysis?.globalScore ?? null,
    journey.analysis?.benchmarkData?.overall
  );

  return (
    <>
      <PageHeader
        title={journey.name}
        description={journey.description ?? undefined}
        actions={
          <div className="flex items-center gap-3">
            <Button variant="outline" asChild>
              <Link href="/journeys">
                <ChevronLeft className="size-4" />
                Journeys
              </Link>
            </Button>
            {canAnalyse && (
              <Button onClick={() => triggerAnalysis()} disabled={isAnalysing}>
                {isAnalysing
                  ? <Loader2 className="size-4 animate-spin" />
                  : <Sparkles className="size-4" />
                }
                {journey.status === 'completed' ? 'Re-analyse' : 'Analyse'}
              </Button>
            )}
          </div>
        }
      />

      <PageContent>
        {/* Analysing */}
        {journey.status === 'analyzing' && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="size-6 text-primary animate-pulse" />
            </div>
            <div className="text-center space-y-1">
              <p className="font-medium text-foreground">Analysing your journey…</p>
              <p className="text-sm text-muted-foreground">
                This usually takes 30–90 seconds. The page will update automatically.
              </p>
            </div>
          </div>
        )}

        {/* Failed */}
        {journey.status === 'failed' && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <AlertTriangle className="size-8 text-warning-foreground" />
            <div className="text-center space-y-1">
              <p className="font-medium text-foreground">Analysis failed</p>
              <p className="text-sm text-muted-foreground">
                {journey.analysis?.errorMessage ?? 'An error occurred during analysis.'}
              </p>
            </div>
            <Button onClick={() => triggerAnalysis()} disabled={isAnalysing}>Try again</Button>
          </div>
        )}

        {/* Draft */}
        {journey.status === 'draft' && (
          <div className="space-y-8">
            <VerticalFunnel steps={journey.steps} isLive={journey.type === 'live'} />
            <Card className="flex flex-col items-center justify-center min-h-64 gap-4 border-dashed p-8">
              <Sparkles className="size-8 text-muted-foreground" />
              <div className="text-center space-y-1">
                <p className="font-medium text-foreground">Ready to analyse</p>
                <p className="text-sm text-muted-foreground">
                  Run AI analysis to identify friction points and get recommendations.
                </p>
              </div>
              {canAnalyse ? (
                <div className="flex flex-col items-center gap-3">
                  <Button onClick={() => triggerAnalysis()} disabled={isAnalysing}>
                    <Sparkles className="size-4" />
                    Analyse journey
                  </Button>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Friction points</span>
                    <span>·</span>
                    <span>Benchmark comparison</span>
                    <span>·</span>
                    <span>Prioritised fixes</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Add screenshots to your steps before analysing.
                </p>
              )}
            </Card>
          </div>
        )}

        {/* Results */}
        {hasResults && journey.analysis && (
          <div className="space-y-8">

            {/* 1. Metrics row */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <MetricCard
                label="UX Score"
                value={String(journey.analysis.globalScore ?? '—')}
                sub={benchPos.label}
                valueClassName={scoreColor(journey.analysis.globalScore ?? 0)}
              />
              <MetricCard
                label="Benchmark"
                value={benchPos.tier}
                sub="vs. your segment"
                valueClassName={benchPos.color}
              />
              <MetricCard
                label="Critical issues"
                value={String(criticalCount)}
                sub={`${journey.analysis.frictionPoints.length} total friction points`}
                valueClassName={criticalCount > 0 ? 'text-destructive' : 'text-success'}
              />
              <MetricCard
                label="P0 actions"
                value={String(p0Count)}
                sub={`${journey.analysis.recommendations.length} total recommendations`}
                valueClassName={p0Count > 0 ? 'text-warning-foreground' : 'text-success'}
              />
            </div>

            {/* 2. Summary */}
            <Card className="p-6 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Analysis summary
              </p>
              <p className="text-sm text-foreground leading-relaxed">{journey.analysis.summary}</p>
            </Card>

            {/* 3. Funnel */}
            <VerticalFunnel
              steps={journey.steps}
              isLive={journey.type === 'live'}
              benchmarkSteps={journey.analysis.benchmarkData?.steps}
            />

            {/* 4. Friction points */}
            {sortedFriction.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="size-4 text-destructive" />
                  <h2 className="text-lg font-semibold text-foreground">Friction points</h2>
                  <span className="text-sm text-muted-foreground">({sortedFriction.length})</span>
                </div>
                <div className="space-y-3">
                  {sortedFriction.map((fp, i) => (
                    <FrictionCard key={i} fp={fp} steps={journey.steps} />
                  ))}
                </div>
              </section>
            )}

            {/* 5. Recommendations */}
            {journey.analysis.recommendations.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Target className="size-4 text-muted-foreground" />
                  <h2 className="text-lg font-semibold text-foreground">Recommendations</h2>
                  <span className="text-sm text-muted-foreground">
                    ({journey.analysis.recommendations.length})
                  </span>
                </div>
                <div className="space-y-3">
                  {journey.analysis.recommendations.map((rec, i) => (
                    <RecommendationCard key={i} rec={rec} />
                  ))}
                </div>
              </section>
            )}

            {/* 6. Benchmark detail */}
            {journey.analysis.benchmarkData?.overall && (
              <BenchmarkSection
                benchmark={journey.analysis.benchmarkData.overall}
                steps={journey.steps}
              />
            )}

            {/* 7. Heuristic scores — collapsible */}
            {journey.analysis.benchmarkData?.heuristicScores && (
              <section>
                <Button
                  variant="ghost"
                  className="w-full justify-between rounded-lg border border-border bg-card px-6 py-4 h-auto hover:bg-muted"
                  onClick={() => setHeuristicsOpen((o) => !o)}
                >
                  <span className="text-sm font-semibold text-foreground">Heuristic breakdown</span>
                  {heuristicsOpen
                    ? <ChevronUp className="size-4 text-muted-foreground" />
                    : <ChevronDown className="size-4 text-muted-foreground" />
                  }
                </Button>
                {heuristicsOpen && (
                  <div className="rounded-b-lg border border-t-0 border-border bg-card p-6">
                    <HeuristicGrid scores={journey.analysis.benchmarkData.heuristicScores} />
                  </div>
                )}
              </section>
            )}

          </div>
        )}
      </PageContent>
    </>
  );
}

// ─── Metric card ───────────────────────────────────────────────────────────────

function MetricCard({ label, value, sub, valueClassName }: {
  label: string;
  value: string;
  sub: string;
  valueClassName?: string;
}) {
  return (
    <Card className="p-6 space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn('text-3xl font-bold leading-none', valueClassName)}>{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </Card>
  );
}

// ─── Vertical funnel ───────────────────────────────────────────────────────────

function VerticalFunnel({ steps, isLive, benchmarkSteps }: {
  steps: Step[];
  isLive: boolean;
  benchmarkSteps?: Array<{ step: number; stepLabel: string; percentiles: { p50: number } }>;
}) {
  const rates = steps.map((s) => (s.conversionRate ? parseFloat(s.conversionRate) : null));
  const firstRate = rates.find((r) => r !== null) ?? 100;
  const hasThumbnails = steps.some((s) => s.screenshotUrl);

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
        <BarChart2 className="size-4 text-muted-foreground" />
        Funnel steps
      </h2>
      <Card className="p-6">
        <div className="space-y-1">
          {steps.map((step, i) => {
            const rate = rates[i];
            const prevRate = i > 0 ? rates[i - 1] : null;
            const dropOff =
              rate !== null && prevRate !== null ? prevRate - rate : null;
            const barWidthPct =
              rate !== null ? Math.max((rate / firstRate) * 100, 8) : 100;
            const benchmark = benchmarkSteps?.find((b) => b.step === step.stepOrder);
            const vsP50 =
              benchmark && rate !== null ? rate - benchmark.percentiles.p50 : null;

            return (
              <div key={step.id}>
                {/* Drop-off connector */}
                {i > 0 && dropOff !== null && dropOff > 0 && (
                  <div className={cn(
                    'flex items-center gap-2 py-2',
                    hasThumbnails ? 'pl-14' : 'pl-3'
                  )}>
                    <div className="w-px h-3 bg-border" />
                    <span className="text-xs font-medium text-destructive">
                      -{dropOff.toFixed(1)}% drop-off
                    </span>
                  </div>
                )}

                {/* Bar row */}
                <div className="flex items-center gap-3">
                  {/* Screenshot thumbnail */}
                  {hasThumbnails && (
                    <div className="shrink-0 w-10 h-8 rounded border border-border overflow-hidden bg-muted">
                      {step.screenshotUrl ? (
                        <img
                          src={step.screenshotUrl}
                          alt={step.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BarChart2 className="size-3 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex-1 relative h-11 bg-muted rounded-lg overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-primary/20 border-r-2 border-primary/30 rounded-lg transition-all duration-500"
                      style={{ width: `${barWidthPct}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-between px-4">
                      <span className="text-sm font-medium text-foreground">{step.name}</span>
                      {isLive && rate !== null && (
                        <span className="text-sm font-bold text-foreground">{rate}%</span>
                      )}
                    </div>
                  </div>

                  {/* vs benchmark */}
                  <div className="w-28 shrink-0 text-right">
                    {vsP50 !== null ? (
                      <span className={cn(
                        'text-xs font-medium',
                        vsP50 >= 0 ? 'text-success' : 'text-destructive'
                      )}>
                        {vsP50 >= 0 ? '+' : ''}{vsP50.toFixed(1)}% vs p50
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">no benchmark</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </section>
  );
}

// ─── Friction card ─────────────────────────────────────────────────────────────

function FrictionCard({ fp, steps }: { fp: FrictionPoint; steps: Step[] }) {
  const cfg = SEVERITY_CONFIG[fp.severity];
  const step = steps.find((s) => s.stepOrder === fp.step);

  return (
    <Card className={cn('border-l-4 p-6 space-y-3', cfg.borderLeft)}>
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={cfg.variant}>{cfg.label}</Badge>
          {step && (
            <span className="text-xs text-muted-foreground">
              Step {fp.step}: {step.name}
            </span>
          )}
          <Badge variant="default">{formatCategory(fp.category)}</Badge>
        </div>
        <p className="text-sm font-medium text-foreground">{fp.issue}</p>
      </div>
      <p className="text-sm text-muted-foreground">{fp.impact}</p>
      {fp.evidence && (
        <p className="text-xs text-muted-foreground border-l-2 border-border pl-3 italic">
          {fp.evidence}
        </p>
      )}
    </Card>
  );
}

// ─── Recommendation card ───────────────────────────────────────────────────────

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const priority = PRIORITY_CONFIG[rec.priority];

  return (
    <Card className={cn('p-6 space-y-3', rec.priority === 'p0' && 'border-destructive/30')}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className={cn(
            'inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-bold',
            priority.className
          )}>
            {priority.label}
          </span>
          <p className="text-sm font-medium text-foreground">{rec.title}</p>
        </div>
        <Badge variant="default" className="shrink-0">{EFFORT_LABELS[rec.effort]}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">{rec.description}</p>
      {rec.expectedImpact && (
        <div className="flex items-start gap-2 rounded-lg bg-success/5 border border-success/10 px-3 py-2">
          <CheckCircle2 className="size-3.5 shrink-0 mt-0.5 text-success" />
          <p className="text-xs text-success">{rec.expectedImpact}</p>
        </div>
      )}
    </Card>
  );
}

// ─── Heuristic grid ────────────────────────────────────────────────────────────

function HeuristicGrid({ scores }: { scores: HeuristicScores }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(Object.entries(scores) as [keyof HeuristicScores, number][]).map(([key, value]) => (
        <div key={key} className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {HEURISTIC_LABELS[key]}
            </span>
            <span className={cn('text-sm font-bold', scoreColor(value))}>{value}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                value >= 70 ? 'bg-success' : value >= 50 ? 'bg-warning' : 'bg-destructive'
              )}
              style={{ width: `${value}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Benchmark section ─────────────────────────────────────────────────────────

function BenchmarkSection({
  benchmark,
  steps,
}: {
  benchmark: { percentiles: { p25: number; p50: number; p75: number; p90: number } };
  steps: Step[];
}) {
  const overallRate =
    steps.reduce((product, s) => {
      const rate = s.conversionRate ? parseFloat(s.conversionRate) / 100 : 1;
      return product * rate;
    }, 1) * 100;

  const p = benchmark.percentiles;

  const verdict =
    overallRate >= p.p75
      ? 'You are in the top quartile for your segment.'
      : overallRate >= p.p50
      ? 'You are above the median for your segment.'
      : overallRate >= p.p25
      ? 'You are below the median — there is clear room to improve.'
      : 'You are in the bottom quartile — high improvement potential.';

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground">Benchmark comparison</h2>
      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Overall conversion rate</span>
          <span className="text-lg font-bold text-foreground">{overallRate.toFixed(1)}%</span>
        </div>

        <div className="space-y-2">
          <div className="relative h-3 rounded-full bg-muted overflow-hidden">
            <div className="absolute inset-0 flex">
              <div className="bg-destructive/20" style={{ width: `${p.p25}%` }} />
              <div className="bg-warning/20"    style={{ width: `${p.p50 - p.p25}%` }} />
              <div className="bg-success/20"    style={{ width: `${p.p75 - p.p50}%` }} />
              <div className="bg-success/40 flex-1" />
            </div>
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-primary"
              style={{ left: `${Math.min(overallRate, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>p25: {p.p25}%</span>
            <span>p50: {p.p50}%</span>
            <span>p75: {p.p75}%</span>
            <span>p90: {p.p90}%</span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{verdict}</p>
      </Card>
    </section>
  );
}

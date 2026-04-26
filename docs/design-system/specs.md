# Prioris — Brand Book

## Product

**What it is:** Funnel benchmarking and optimization tool for product teams (PMs, designers, growth).

**Core value:** Helps users understand if their conversion rates are good or bad, and what to improve.

---

## Brand Personality

- Data-driven
- Trustworthy
- Clear
- Efficient
- Professional — slightly premium, not playful

**Tone:** Rational and objective. Minimal, no unnecessary decoration.

**Design inspiration:** Stripe (clean, polished, modern), Linear (structured, efficient UI)

---

## Color System

### Brand

| Token | Hex | Usage |
|-------|-----|-------|
| `--primary` | `#025E73` | Main brand color — CTAs, links, active states |
| `--primary-dark` | `#011F26` | Strong contrast — headers, dark accents |

### Status

| Token | Hex | Usage |
|-------|-----|-------|
| `--success` | `#4E926E` | Above average / passing |
| `--stable` | `#96C960` | Marginal / borderline |
| `--warning` | `#E6B800` | Below average / needs attention |
| `--destructive` | — | Critical / broken (system red) |

### Neutrals

| Token | Hex | Usage |
|-------|-----|-------|
| `--background` | `#F8FAFC` | App background |
| `--card` | `#FFFFFF` | Surface (cards, panels, modals) |
| `--border` | `#E2E8F0` | All borders |
| `--foreground` | `#0F172A` | Primary text |
| `--muted-foreground` | `#64748B` | Secondary text, labels, captions |

**Rules:**
- Use colors sparingly — most UI relies on neutrals
- Color only for meaning: status, highlights, primary actions
- Never use status colors decoratively

---

## Typography

**Font:** Inter (Google Fonts)

### Scale

| Name | Size | Usage |
|------|------|-------|
| `text-3xl` | 30px | Page titles (h1) |
| `text-2xl` | 24px | Section headers (h2) |
| `text-xl` | 20px | Card titles, dialogs (h3) |
| `text-lg` | 18px | Subheadings (h4) |
| `text-base` | 16px | Body, buttons, inputs — **minimum for interactive elements** |
| `text-sm` | 14px | Secondary labels, table cells, captions |
| `text-xs` | 12px | Very limited — never on interactive elements |

**Rules:**
- Navigation and buttons: minimum 16px
- Strong hierarchy — clear difference between levels
- `leading-relaxed` for body text, `leading-snug` for headings
- Semibold (600) for headings, Medium (500) for labels, Regular (400) for body

---

## Spacing & Layout

**Scale:** 4 / 8 / 12 / 16 / 24 / 32px

**Density:** Medium — not compact, not too spaced. Prioritize clarity over density.

**Page padding:** `px-8 py-6` (32px horizontal, 24px vertical)

### Layout Structure

```
┌─────────────────────────────────────────────┐
│  Sidebar (240px fixed)  │  Main (flex-1)    │
│                         │                   │
│  Logo (h-16)            │  PageHeader       │
│  ─────────────────      │  ─────────────    │
│  Nav items              │  PageContent      │
│                         │                   │
│  ─────────────────      │                   │
│  Bottom nav             │                   │
└─────────────────────────────────────────────┘
```

---

## Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 6px | Small elements (checkboxes, tags) |
| `--radius-md` | 8px | Standard — buttons, inputs, badges |
| `--radius-lg` | 12px | Cards, modals, popovers |
| `--radius-xl` | 16px | Large overlays |

---

## Shadows

Very subtle — mostly flat UI with light elevation.

Cards: `box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)`

---

## Components

### Button

- **Default:** h-10 (40px), 16px font, brand teal fill
- **Secondary:** neutral fill, no color
- **Outline:** border only, no fill
- **Ghost:** no border, no fill — for toolbar/icon actions
- **Destructive:** red tint — for delete/irreversible actions
- **Small (sm):** h-8, 14px — table actions, secondary toolbars only

### Input

- h-10, 16px font
- Border `--border`, focus highlights `--primary`
- Optional `startIcon` / `endIcon` slots

### Card

- White surface, `rounded-lg` (12px), 1px border, subtle shadow
- Slots: `CardHeader / CardTitle / CardDescription / CardContent / CardFooter`

### Badge

Status-coded, subtle tinted backgrounds:

| Variant | Use case |
|---------|----------|
| `success` | Above average conversion |
| `stable` | Marginal / borderline |
| `warning` | Below average |
| `destructive` | Critical issue |
| `primary` | Brand highlight |
| `default` | Neutral label |

### Table

- `TableHead`: h-11, uppercase, `text-xs`, muted — not dense
- `TableCell`: h-14, `text-base` — comfortable row height
- Row hover: `bg-muted/40`

### Dialog

- `rounded-xl` (16px), border, subtle shadow
- Backdrop: `bg-foreground/20 backdrop-blur-sm`
- Slots: `DialogHeader / DialogTitle / DialogDescription / DialogFooter`

---

## What to Avoid

- Dense UI — too many elements without breathing room
- Small text on interactive elements (below 16px)
- Overuse of color — use neutrals first
- Flat hierarchy — always differentiate heading levels clearly
- Visual noise — decoration without purpose

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold leading-tight transition-colors select-none",
  {
    variants: {
      variant: {
        /** Neutral — default state, no strong signal */
        default:
          "bg-muted text-muted-foreground border border-border",
        /** Above average / passing */
        success:
          "bg-success/10 text-success border border-success/20",
        /** Marginal / watch */
        stable:
          "bg-stable/15 text-stable-foreground border border-stable/25",
        /** Below average / needs work */
        warning:
          "bg-warning/15 text-warning-foreground border border-warning/25",
        /** Critical / broken */
        destructive:
          "bg-destructive/10 text-destructive border border-destructive/20",
        /** Brand accent — for highlights */
        primary:
          "bg-primary/10 text-primary border border-primary/20",
        /** Solid dark — for strong labels */
        dark:
          "bg-primary-dark text-white border-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => (
    <span
      ref={ref}
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
)
Badge.displayName = "Badge"

export { Badge, badgeVariants }

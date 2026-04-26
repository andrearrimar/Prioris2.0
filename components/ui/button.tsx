import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // Base: 16px font, clear focus ring, no decoration
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent bg-clip-padding text-base font-medium whitespace-nowrap transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** Primary CTA — brand teal */
        default:
          "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
        /** Secondary fill — subtle neutral */
        secondary:
          "bg-muted text-foreground border-border hover:bg-border active:bg-border/80",
        /** Outlined — no fill */
        outline:
          "border-border bg-transparent text-foreground hover:bg-muted active:bg-muted/70",
        /** Ghost — no border, no fill */
        ghost:
          "text-foreground hover:bg-muted active:bg-muted/70",
        /** Danger */
        destructive:
          "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20 active:bg-destructive/25 focus-visible:ring-destructive",
        /** Inline text link */
        link:
          "text-primary underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        /** Default: 40px height, 16px font — minimum for interactive elements */
        default: "h-10 px-4 py-2",
        /** Compact: for table actions, secondary toolbar items */
        sm:      "h-8 px-3 text-sm rounded-md",
        /** Large: primary CTAs, onboarding */
        lg:      "h-11 px-6",
        /** Square icon button */
        icon:    "size-10",
        "icon-sm": "size-8 text-sm rounded-md",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

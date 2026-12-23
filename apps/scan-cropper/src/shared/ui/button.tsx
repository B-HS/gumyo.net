import type { ComponentProps, FC } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@shared/lib/utils'

const buttonVariants = cva(
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[2px] border border-transparent text-[11px] font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-scan disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-3.5',
    {
        variants: {
            variant: {
                default: 'bg-foreground text-background hover:bg-foreground/85',
                outline: 'border-border bg-transparent text-foreground hover:border-foreground',
                secondary: 'bg-muted text-foreground hover:bg-muted/70',
                ghost: 'text-foreground hover:bg-muted',
                destructive: 'bg-scan text-white hover:bg-scan/85',
                link: 'text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground',
            },
            size: {
                default: 'h-8 px-3',
                sm: 'h-7 px-2 text-[10px]',
                lg: 'h-9 px-4',
                icon: 'size-8',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
)

type ButtonProps = ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean
    }

export const Button: FC<ButtonProps> = ({ className, variant, size, asChild = false, ...props }) => {
    const Component = asChild ? Slot.Root : 'button'

    return <Component data-slot='button' className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

import { buttonVariants } from '@sharpening/core/components/button'
import Link from 'next/link'
import type { ComponentProps, FC } from 'react'
import { cn } from '@lib/utils'

type BarLinkProps = ComponentProps<typeof Link> & { isActive: boolean }

export const BarLink: FC<BarLinkProps> = ({ isActive, className, ...props }) => (
    <Link
        aria-current={isActive ? 'page' : undefined}
        className={cn(
            buttonVariants({ variant: 'ghost', size: 'bar' }),
            'border-e border-border text-muted-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-[inset_0_-1px_0_0_var(--sp-foreground)]',
            className,
        )}
        {...props}
    />
)

import Link from 'next/link'
import { type FC, type ReactNode, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { BarIconButton, type BarIconButtonProps } from '@shared/ui/bar-icon-button'
import { CountText } from '@shared/ui/count-text'

type Reaction = { isActive: boolean; isPending?: boolean; onToggle: () => void }

export type ReactionToggleProps = Pick<BarIconButtonProps, 'label' | 'line' | 'isWide' | 'hasTooltip' | 'linkComponent' | 'className'> & {
    icon: ReactNode
    count?: number
} & (Reaction | { href: string })

const IDLE_CLASS = 'text-muted-foreground hover:text-foreground'

const getToggleProps = ({ isActive, isPending = false, onToggle }: Reaction) => ({
    'aria-pressed': isActive,
    'aria-busy': isPending || undefined,
    'aria-disabled': isPending || undefined,
    'className': cn(isActive ? 'text-foreground [&_svg]:fill-current' : IDLE_CLASS, isPending && 'cursor-progress *:opacity-40'),
    'onClick': isPending ? undefined : onToggle,
})

/**
 * Bar cell for a like, a bookmark or a star. The name stays the same and `aria-pressed` tells the state. `href` draws the sign-in link that a guest gets.
 * Without `count` the cell is only an icon, so it shows its name in a tooltip: `hasTooltip` turns that off and `isWide` fits the second last cell of a page bar.
 */
export const ReactionToggle: FC<ReactionToggleProps> = ({
    icon,
    label,
    count,
    line = 'start',
    isWide,
    hasTooltip,
    linkComponent,
    className,
    ...reaction
}) => {
    const countId = useId()

    const href = 'href' in reaction ? reaction.href : undefined
    const { className: stateClassName, ...stateProps } = 'href' in reaction ? { className: IDLE_CLASS } : getToggleProps(reaction)
    const iconSlot = (
        <span aria-hidden='true' className='flex'>
            {icon}
        </span>
    )

    if (count === undefined)
        return (
            <BarIconButton
                data-slot='reaction-toggle'
                label={label}
                line={line}
                isWide={isWide}
                hasTooltip={hasTooltip}
                href={href}
                linkComponent={linkComponent}
                className={cn(stateClassName, className)}
                {...stateProps}>
                {iconSlot}
            </BarIconButton>
        )

    const LinkComponent = linkComponent ?? Link
    const isLink = href !== undefined
    const content = (
        <>
            {iconSlot}
            <span id={countId} className='flex'>
                <CountText value={count} />
            </span>
        </>
    )

    return (
        <Button
            data-slot='reaction-toggle'
            asChild={isLink}
            type={isLink ? undefined : 'button'}
            variant='ghost'
            size='bar-sm'
            aria-label={label}
            aria-describedby={countId}
            className={cn(BAR_LINE_CLASS[line], 'min-w-20', stateClassName, className)}
            {...stateProps}>
            {isLink ? <LinkComponent href={href}>{content}</LinkComponent> : content}
        </Button>
    )
}

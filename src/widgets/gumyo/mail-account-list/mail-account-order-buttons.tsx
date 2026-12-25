import { ArrowDown, ArrowUp } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'

type MailAccountOrderButtonsProps = { name: string; index: number; count: number; onMove: (to: number) => void }

const BUTTON_CLASS_NAME = 'w-9 text-muted-foreground hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-40'

/** Buttons that move a row by one place. They use `aria-disabled` at the ends, so a row moved there keeps the focus. */
export const MailAccountOrderButtons: FC<MailAccountOrderButtonsProps> = ({ name, index, count, onMove }) => {
    const isFirst = index === 0
    const isLast = index === count - 1

    return (
        <div className='flex items-center'>
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${name} 위로`}
                aria-disabled={isFirst || undefined}
                onClick={isFirst ? undefined : () => onMove(index - 1)}
                className={BUTTON_CLASS_NAME}>
                <ArrowUp aria-hidden='true' />
            </Button>
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${name} 아래로`}
                aria-disabled={isLast || undefined}
                onClick={isLast ? undefined : () => onMove(index + 1)}
                className={BUTTON_CLASS_NAME}>
                <ArrowDown aria-hidden='true' />
            </Button>
        </div>
    )
}

import { BadgeAlert, BadgeCheck } from 'lucide-react'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { MemoVerification } from '@entities/memo/database/value.schema'
import { isVerificationOver } from '@entities/memo/database/verification'
import { useToday } from '@shared/hooks/use-today'

type VerificationChipProps = { verification: MemoVerification; text: string }

/** Says that somebody has looked at a row, and stands out once that is too long ago. */
export const VerificationChip: FC<VerificationChipProps> = ({ verification, text }) => {
    const today = useToday() ?? ''

    const isOver = isVerificationOver(verification, today)
    const Icon = isOver ? BadgeAlert : BadgeCheck

    return (
        <Badge data-slot='verification-chip' variant={isOver ? 'warning' : 'success'} className='max-w-full min-w-0 gap-1'>
            <Icon aria-hidden='true' />
            <span className='truncate leading-normal'>{text}</span>
        </Badge>
    )
}

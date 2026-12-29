'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'

/** Shows the rows that a long group keeps back. */
export const MoreRowsButton: FC<{ count: number; onPress: () => void }> = ({ count, onPress }) => {
    const t = useTranslations('memo')
    if (count <= 0) return null
    return (
        <Button type='button' variant='ghost' size='sm' onClick={onPress} className='w-full text-muted-foreground'>
            {t('database.cardsMore', { count })}
        </Button>
    )
}

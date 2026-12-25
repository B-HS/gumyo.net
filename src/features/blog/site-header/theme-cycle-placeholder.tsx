import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_TRACK } from '@shared/constants/site-track'
import { BAR_CELL_STATE_CLASS, BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'

export const ThemeCyclePlaceholder: FC = () => (
    <Button
        type='button'
        variant='ghost'
        size='bar-icon'
        disabled
        aria-label='테마 불러오는 중'
        data-theme-mode='loading'
        className={cn(SITE_TRACK.ICON, BAR_LINE_CLASS.start, BAR_CELL_STATE_CLASS.IDLE, 'disabled:opacity-100')}>
        <Spinner aria-hidden='true' className='size-3.5 text-current opacity-40' />
    </Button>
)

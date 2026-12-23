'use client'

import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { TRIP_VIEWS, type TripView } from '@/shared/constant/trip'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'

export const TRIP_VIEW_PANEL_ID = 'trip-view-panel'

const VIEW_INDICATOR_LAYOUT_ID = 'trip-viewer-view-indicator'

type ViewTabsProps = {
    activeView: TripView
    onSelect: (view: TripView) => void
}

export const ViewTabs: FC<ViewTabsProps> = ({ activeView, onSelect }) => {
    const t = useTranslations('tripViewer')
    return (
        <nav className='flex items-stretch gap-px bg-seam' aria-label={t('viewTabsAria')}>
            {TRIP_VIEWS.map((view) => (
                <button
                    key={view}
                    type='button'
                    aria-pressed={view === activeView}
                    aria-controls={TRIP_VIEW_PANEL_ID}
                    onClick={() => onSelect(view)}
                    className={cn(
                        'relative isolate bg-background px-3 text-xs font-medium whitespace-nowrap outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                        view === activeView ? 'text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}>
                    {view === activeView && (
                        <motion.span
                            aria-hidden
                            layoutId={VIEW_INDICATOR_LAYOUT_ID}
                            className='absolute inset-0 -z-10 bg-card shadow-[inset_0_-1px_0_0_var(--sp-foreground)]'
                            transition={{ duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD }}
                        />
                    )}
                    {t(`views.${view}`)}
                </button>
            ))}
        </nav>
    )
}

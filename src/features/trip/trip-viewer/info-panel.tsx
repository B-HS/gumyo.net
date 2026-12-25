'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@sharpening/core/components/accordion'
import type { TripInfoSectionDetail } from '@entities/trip/trip/trip.type'
import type { DaySummaryRow } from '@features/trip/trip-viewer/day-summary-table'
import { InfoBlocks } from '@features/trip/trip-viewer/info-blocks'
import { Section } from '@shared/ui/section'

export type InfoPanelProps = {
    sections: readonly TripInfoSectionDetail[]
    days: readonly DaySummaryRow[]
}

export const InfoPanel: FC<InfoPanelProps> = ({ sections, days }) => {
    const t = useTranslations('tripViewer')

    return (
        <Section title={t('infoTitle')}>
            <Accordion type='multiple' defaultValue={sections.filter(({ isDefaultOpen }) => isDefaultOpen).map(({ id }) => id)}>
                {sections.map(({ id, title, blocks }) => (
                    <AccordionItem key={id} value={id}>
                        <AccordionTrigger className='gap-2.5 px-3.5 text-sm wrap-anywhere'>{title}</AccordionTrigger>
                        <AccordionContent className='flex flex-col gap-3 px-3.5 pt-1 pb-4 text-sm wrap-anywhere text-foreground'>
                            <InfoBlocks blocks={blocks} days={days} />
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </Section>
    )
}

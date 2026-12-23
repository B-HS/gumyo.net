'use client'

import { useRouter } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useCreateTrip, useCreateTripFromTemplate } from '@/entities/trip/trip.query'
import type { TripCreateValues } from '@/entities/trip/trip.validate'
import { TripCreateForm } from '@/features/trips/trip-create-form'
import { TripTemplateCard } from '@/features/trips/trip-template-card'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@/shared/constant/template/model-example'
import { FadeIn } from '@/shared/ui/motion/fade-in'
import { PageBar } from '@/shared/ui/page-bar'
import { SectionBar } from '@/shared/ui/section-bar'

const TEMPLATE_DELAY = 0.06

export const TripCreateWidget: FC = () => {
    const t = useTranslations('trips.create')
    const router = useRouter()
    const createTrip = useCreateTrip()
    const createFromTemplate = useCreateTripFromTemplate()
    const templateHighlights = [
        t('days', { n: MODEL_EXAMPLE_TRIP_TEMPLATE.days.length }),
        t('schedules', { n: MODEL_EXAMPLE_TRIP_TEMPLATE.days.reduce((total, day) => total + day.scheduleItems.length, 0) }),
        t('routes', { n: MODEL_EXAMPLE_TRIP_TEMPLATE.days.reduce((total, day) => total + day.routes.length, 0) }),
        t('bookings', { n: MODEL_EXAMPLE_TRIP_TEMPLATE.bookings.length }),
    ]

    const handleCreate = (values: TripCreateValues) => createTrip.mutate(values, { onSuccess: (created) => router.push(`/trips/${created.id}/edit`) })

    const handleCreateFromTemplate = () =>
        createFromTemplate.mutate(MODEL_EXAMPLE_TRIP_TEMPLATE, { onSuccess: (created) => router.push(`/trips/${created.id}`) })

    return (
        <div className='flex flex-1 flex-col gap-px bg-seam'>
            <PageBar title={t('title')} description={t('description')} />
            <div className='grid gap-px bg-seam lg:grid-cols-2'>
                <FadeIn as='section' className='flex flex-col gap-px bg-seam'>
                    <SectionBar title={t('blank')} />
                    <div className='flex-1 bg-card px-3 py-4'>
                        <TripCreateForm isPending={createTrip.isPending} onSubmit={handleCreate} />
                    </div>
                </FadeIn>
                <FadeIn as='section' className='flex flex-col gap-px bg-seam' delay={TEMPLATE_DELAY}>
                    <SectionBar title={t('templateTitle')} />
                    <div className='flex-1 bg-card px-3 py-4'>
                        <TripTemplateCard
                            title={MODEL_EXAMPLE_TRIP_TEMPLATE.title}
                            description={t('templateDescription')}
                            highlights={templateHighlights}
                            isPending={createFromTemplate.isPending}
                            onCreate={handleCreateFromTemplate}
                        />
                    </div>
                </FadeIn>
            </div>
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
        </div>
    )
}

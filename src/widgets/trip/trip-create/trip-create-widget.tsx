'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useRef } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import { useCreateTrip, useCreateTripFromTemplate } from '@entities/trip/trip/trip.query'
import type { TripCreateValues } from '@entities/trip/trip/trip.validate'
import { PageFrame } from '@features/app-shell/page-frame'
import { TripCreateForm } from '@features/trip/trip-create-form/trip-create-form'
import { TripTemplateCard } from '@features/trip/trip-create-form/trip-template-card'
import { Link, useRouter } from '@shared/i18n/navigation'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@shared/trip/constants/model-example'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { FadeIn } from '@shared/trip/ui/fade-in'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { Section } from '@shared/ui/section'

const TEMPLATE_DELAY = 0.06
const COLUMN_CLASS = 'flex min-w-0 flex-col border-b border-border'

const { title: templateTitle, days, bookings } = MODEL_EXAMPLE_TRIP_TEMPLATE
const SCHEDULE_COUNT = days.reduce((total, { scheduleItems }) => total + scheduleItems.length, 0)
const ROUTE_COUNT = days.reduce((total, { routes }) => total + routes.length, 0)

/**
 * New trip screen. Both ways to create share one lock, which stays closed after a success until the next screen replaces this one.
 */
export const TripCreateWidget: FC = () => {
    const isCreatingRef = useRef(false)

    const formId = useId()
    const t = useTranslations('trips.create')
    const tActions = useTranslations('common.actions')
    const router = useRouter()
    const createTrip = useCreateTrip()
    const createFromTemplate = useCreateTripFromTemplate()

    const isFormBusy = createTrip.isPending || createTrip.isSuccess
    const isTemplateBusy = createFromTemplate.isPending || createFromTemplate.isSuccess

    const unlock = () => {
        isCreatingRef.current = false
    }

    const handleCreate = (values: TripCreateValues) => {
        if (isCreatingRef.current) return

        isCreatingRef.current = true
        createTrip.mutate(values, { onSuccess: ({ id }) => router.push(`${TRIPS_PATH}/${id}/edit`), onError: unlock })
    }

    const handleCreateFromTemplate = () => {
        if (isCreatingRef.current) return

        isCreatingRef.current = true
        createFromTemplate.mutate(MODEL_EXAMPLE_TRIP_TEMPLATE, {
            onSuccess: ({ id }) => router.push(`${TRIPS_PATH}/${id}`),
            onError: unlock,
        })
    }

    return (
        <PageFrame
            title={t('title')}
            description={t('description')}
            bottom={
                <BottomBar
                    status={
                        <div role='status' className='flex min-w-0'>
                            {isFormBusy ? (
                                <Marker tone='neutral' label={t('labels.submitting')} className='min-w-0 *:last:truncate *:last:leading-normal' />
                            ) : null}
                        </div>
                    }
                    actions={
                        <>
                            <BarButton label={tActions('cancel')} href={TRIPS_PATH} linkComponent={Link} />
                            <BarButton
                                type='submit'
                                form={formId}
                                tone='signal'
                                label={t('labels.submit')}
                                isBusy={isFormBusy}
                                disabled={isTemplateBusy}
                            />
                        </>
                    }
                />
            }>
            <div className='grid lg:grid-cols-2'>
                <FadeIn className={`${COLUMN_CLASS} lg:border-e`}>
                    <Section title={t('blank')} className='flex-1'>
                        <TripCreateForm id={formId} isCreated={createTrip.isSuccess} onSubmit={handleCreate} />
                    </Section>
                </FadeIn>
                <FadeIn className={COLUMN_CLASS} delay={TEMPLATE_DELAY}>
                    <Section title={t('templateTitle')} className='flex-1'>
                        <TripTemplateCard
                            title={templateTitle}
                            description={t('templateDescription')}
                            highlights={[
                                t('days', { n: days.length }),
                                t('schedules', { n: SCHEDULE_COUNT }),
                                t('routes', { n: ROUTE_COUNT }),
                                t('bookings', { n: bookings.length }),
                            ]}
                            isPending={isTemplateBusy}
                            isDisabled={isFormBusy}
                            onCreate={handleCreateFromTemplate}
                        />
                    </Section>
                </FadeIn>
            </div>
        </PageFrame>
    )
}

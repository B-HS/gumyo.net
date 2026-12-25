'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { ExternalLink } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { useUpdateShareSettings } from '@entities/trip/trip/trip.query'
import { type ShareSettingsInput, shareSettingsSchema, type ShareSettingsValues } from '@entities/trip/trip/trip.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_UNDEFINED, FORM_SECTION_CONTENT_CLASS } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { SITES } from '@shared/constants/site'
import { getPathname } from '@shared/i18n/navigation'
import { CopyButton } from '@shared/ui/copy-button'
import { Section } from '@shared/ui/section'
import { SwitchField } from '@shared/ui/switch-field'

export type SharePanelProps = {
    tripId: string
    defaultValues: ShareSettingsInput
    savedSlug: string | null
}

const SLUG_PLACEHOLDER = 'model-trip-2026'

/** Public link settings of a trip. Render it only for the owner, because nobody else may save them. */
export const SharePanel: FC<SharePanelProps> = ({ tripId, defaultValues, savedSlug }) => {
    const id = useId()
    const locale = useLocale()
    const t = useTranslations('tripEditor.share')
    const { mutateAsync } = useUpdateShareSettings(tripId)
    const form = useForm<ShareSettingsInput, unknown, ShareSettingsValues>({
        resolver: zodResolver(shareSettingsSchema, FORM_ISSUE_OPTIONS),
        defaultValues,
    })
    const slug = useWatch({ control: form.control, name: 'slug' })

    const previewSlug = slug || savedSlug
    const toShareUrl = (value: string) => `${SITES.trip.origin}${getPathname({ href: `/s/${encodeURIComponent(value)}`, locale })}`
    const savedUrl = savedSlug === null ? null : toShareUrl(savedSlug)
    const openLabel = (
        <>
            <ExternalLink aria-hidden='true' />
            {t('openNewTab')}
        </>
    )

    return (
        <TripForm form={form} label={t('publicLink')} onSubmit={(values) => mutateAsync(values)}>
            <Section
                title={t('publicLink')}
                description={t('publicLinkDescription')}
                className='last:border-b'
                contentClassName={FORM_SECTION_CONTENT_CLASS}>
                <Controller
                    control={form.control}
                    name='isPublic'
                    render={({ field: { value, onChange, ...field } }) => (
                        <SwitchField {...field} id={`${id}-public`} label={t('enablePublicLink')} checked={value} onCheckedChange={onChange} />
                    )}
                />
                <TripFormField htmlFor={`${id}-slug`} label={t('shareAddress')} hint={t('slugHint')} error={form.formState.errors.slug?.message}>
                    {(controlProps) => (
                        <Input
                            {...controlProps}
                            className='font-mono'
                            placeholder={SLUG_PLACEHOLDER}
                            autoCapitalize='none'
                            autoComplete='off'
                            spellCheck={false}
                            {...form.register('slug', EMPTY_TO_UNDEFINED)}
                        />
                    )}
                </TripFormField>
                <p data-slot='share-url' className='font-mono text-xs break-all text-muted-foreground'>
                    {previewSlug ? toShareUrl(previewSlug) : t('slugAfterSave')}
                </p>
                <div className='flex flex-wrap gap-2'>
                    <CopyButton
                        text={savedUrl ?? ''}
                        label={t('copyLink')}
                        messages={{ success: t('copySuccess'), error: t('copyFailed') }}
                        disabled={savedUrl === null}
                    />
                    {savedUrl === null ? (
                        <Button type='button' variant='outline' size='sm' disabled>
                            {openLabel}
                        </Button>
                    ) : (
                        <Button asChild variant='outline' size='sm'>
                            <a href={savedUrl} target='_blank' rel='noopener noreferrer'>
                                {openLabel}
                            </a>
                        </Button>
                    )}
                </div>
            </Section>
        </TripForm>
    )
}

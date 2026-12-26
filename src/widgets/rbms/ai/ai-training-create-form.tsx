'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, type FormEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import { canPickTrainingFocus, listTrainableWeaknesses } from '@entities/rbms/ai-profile/ai-profile.schema'
import { useCreateAiTrainingChart } from '@entities/rbms/ai-training/ai-training.query'
import {
    AI_TRAINING_AUTO_FOCUS,
    AI_TRAINING_DEFAULT_INTENSITY,
    AI_TRAINING_ERROR_CODE,
    AI_TRAINING_INTENSITIES,
    type AiTrainingIntensity,
} from '@entities/rbms/ai-training/ai-training.schema'
import { getAiDataNeed } from '@entities/rbms/ai/ai.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiFailureNotice } from '@features/rbms/ai/ai-failure-notice'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { isApiError } from '@shared/api/api-error'
import { Link } from '@shared/i18n/navigation'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { useApiErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { getAiTrainingPath } from '@shared/rbms/lib/ai-path'
import { isAiTrainingPositionalKey } from '@shared/rbms/lib/ai-weakness-key'
import { BusyButton } from '@shared/ui/busy-button'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type AiTrainingCreateFormProps = { initialFocusKey: string | null }

const DEFAULT_NEED = 'weakness_profile'
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'

/** Picks the weakness and how hard to train it. One press asks the AI once and can take minutes. */
export const AiTrainingCreateForm: FC<AiTrainingCreateFormProps> = ({ initialFocusKey }) => {
    const [pickedFocusKey, setPickedFocusKey] = useState(initialFocusKey)
    const [intensity, setIntensity] = useState<AiTrainingIntensity>(AI_TRAINING_DEFAULT_INTENSITY)

    const t = useTranslations('pages.ai.training')
    const getWeaknessLabel = useAiWeaknessLabel()
    const getErrorMessage = useApiErrorMessage()
    const profile = useQuery(aiProfileQueryOptions())
    const create = useCreateAiTrainingChart()

    const weaknesses = profile.data?.weaknesses ?? []
    const focusKeys = [
        ...(canPickTrainingFocus(weaknesses) ? [AI_TRAINING_AUTO_FOCUS] : []),
        ...listTrainableWeaknesses(weaknesses).map(({ key }) => key),
    ]
    const focusKey = focusKeys.find((key) => key === pickedFocusKey) ?? focusKeys[0]
    const isLinkedKeyMissing = profile.data !== undefined && initialFocusKey !== null && !focusKeys.includes(initialFocusKey)

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (focusKey !== undefined && !create.isPending) create.mutate({ focus_key: focusKey, intensity })
    }

    const renderFailure = (error: Error) => {
        const code = isApiError(error) ? error.code : null
        const need = getAiDataNeed(error)

        if (code === AI_TRAINING_ERROR_CODE.LIMIT || code === AI_TRAINING_ERROR_CODE.FOLDER_UNAVAILABLE)
            return (
                <p role='alert' className='text-xs leading-5 break-keep text-destructive'>
                    {code === AI_TRAINING_ERROR_CODE.LIMIT ? t('limitRaced') : getErrorMessage(error)}
                </p>
            )

        return need === null ? <AiFailureNotice error={error} /> : <AiDataNotice need={need} />
    }

    const renderChoice = (key: string) => (
        <>
            <div className='flex flex-wrap items-center gap-2'>
                <OptionSelect
                    aria-label={t('form.focusLabel')}
                    className='w-60 max-w-full'
                    options={focusKeys.map((value) => ({
                        value,
                        label: value === AI_TRAINING_AUTO_FOCUS ? t('form.autoFocus') : getWeaknessLabel(value),
                    }))}
                    value={key}
                    onValueChange={setPickedFocusKey}
                />
                <SegmentedControl
                    aria-label={t('form.intensityLabel')}
                    options={AI_TRAINING_INTENSITIES.map((value) => ({ value, label: t(`form.intensity.${value}.name`) }))}
                    value={intensity}
                    onChange={setIntensity}
                />
                <BusyButton type='submit' size='default' isBusy={create.isPending} busyLabel={t('form.submitting')}>
                    {t('form.submit')}
                </BusyButton>
            </div>
            <p className={NOTE_CLASS}>{t(`form.intensity.${intensity}.description`)}</p>
            {isAiTrainingPositionalKey(key) ? <p className='text-xs leading-5 break-keep'>{t('optionNotice')}</p> : null}
        </>
    )

    return (
        <form aria-label={t('form.label')} noValidate className='flex flex-col gap-3' onSubmit={handleSubmit}>
            <p className={NOTE_CLASS}>{t('form.description')}</p>
            <AiPanelStatus query={profile} loadingLabel={t('form.loading')} errorTitle={t('form.loadError')} />
            {profile.data !== undefined && focusKey === undefined ? <AiDataNotice need={profile.data.notice?.need ?? DEFAULT_NEED} /> : null}
            {isLinkedKeyMissing ? <p className={NOTE_CLASS}>{t('form.linkedKeyMissing')}</p> : null}
            {focusKey === undefined ? null : renderChoice(focusKey)}
            {create.isPending ? (
                <p role='status' className={NOTE_CLASS}>
                    {t('form.pending')}
                </p>
            ) : null}
            {create.isError ? renderFailure(create.error) : null}
            {create.data === undefined ? null : (
                <p role='status' className='flex flex-wrap items-center gap-2 text-xs leading-5'>
                    {t('form.created', { title: create.data.title })}
                    <Button asChild variant='outline' size='xs'>
                        <Link href={getAiTrainingPath(create.data.id)}>{t('form.openDetail')}</Link>
                    </Button>
                </p>
            )}
        </form>
    )
}

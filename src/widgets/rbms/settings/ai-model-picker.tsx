'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { aiModelsQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { useSetAiModel } from '@entities/rbms/ai/ai.query'
import type { AiProvider } from '@entities/rbms/ai/ai.schema'
import { AiModelIdForm } from '@features/rbms/ai-settings/ai-model-id-form'
import { AiModelSelect } from '@features/rbms/ai-settings/ai-model-select'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { useApiErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

type AiModelPickerProps = { provider: AiProvider; model: string | null }

const NOTE_CLASS = 'text-2xs leading-4 text-muted-foreground'

/** Shows the chosen model. The list is only asked for once it is opened, because the provider is called for it. */
export const AiModelPicker: FC<AiModelPickerProps> = ({ provider, model }) => {
    const toggleButtonRef = useRef<HTMLButtonElement>(null)
    const [isOpen, setIsOpen] = useState(false)

    const t = useTranslations('settings.modelPicker')
    const tUi = useTranslations('ui')
    const manualInputId = useId()
    const getApiErrorMessage = useApiErrorMessage()
    const { data: models, isError, error, isFetching, refetch } = useQuery({ ...aiModelsQueryOptions(provider), enabled: isOpen })
    const setModel = useSetAiModel()

    const providerLabel = AI_PROVIDER_LABEL[provider]
    const openAction = model ? 'change' : 'select'

    const handleModelChange = (nextModel: string) =>
        setModel.mutate(
            { provider, model: nextModel },
            {
                onSuccess: () => {
                    toggleButtonRef.current?.focus()
                    setIsOpen(false)
                    toast.success(t('changed', { provider: providerLabel, model: nextModel }))
                },
            },
        )

    const renderList = () => {
        if (models && models.length > 0)
            return (
                <>
                    <AiModelSelect models={models} value={model} isDisabled={setModel.isPending} onValueChange={handleModelChange} />
                    <p className={NOTE_CLASS}>{t('unverifiedNote')}</p>
                </>
            )

        if (!models && !isError) return <ListSkeleton label={t('listLoading', { provider: providerLabel })} count={1} hasClosingLine={false} />

        return (
            <>
                {models ? (
                    <p className={NOTE_CLASS}>{t('listEmpty')}</p>
                ) : (
                    <SettingsLoadError
                        className='p-0'
                        title={t('listError')}
                        description={getApiErrorMessage(error) ?? undefined}
                        isRetrying={isFetching}
                        onRetry={refetch}
                    />
                )}
                <AiModelIdForm
                    inputId={manualInputId}
                    label={t('manualInputLabel', { provider: providerLabel })}
                    isPending={setModel.isPending}
                    onSubmitModel={handleModelChange}
                />
            </>
        )
    }

    return (
        <div className='flex min-w-0 flex-col gap-2'>
            <div className='flex flex-wrap items-center gap-2 text-xs leading-4'>
                <span className='text-muted-foreground'>{t('modelLabel')}</span>
                {model ? <code className='min-w-0 font-mono wrap-anywhere'>{model}</code> : <Badge variant='outline'>{t('notSelected')}</Badge>}
                <Button
                    ref={toggleButtonRef}
                    type='button'
                    variant='outline'
                    size='sm'
                    aria-expanded={isOpen}
                    aria-label={isOpen ? t('closeListLabel', { provider: providerLabel }) : t(`${openAction}Label`, { provider: providerLabel })}
                    onClick={() => setIsOpen(!isOpen)}>
                    {isOpen ? tUi('close') : t(openAction)}
                </Button>
            </div>
            {model === null && !isOpen && <p className='text-2xs leading-4 text-warning'>{t('noModelWarning')}</p>}
            {isOpen && renderList()}
        </div>
    )
}

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiModel } from '@entities/rbms/ai/ai.schema'
import { OptionSelect } from '@shared/ui/option-select'

export type AiModelSelectProps = {
    models: readonly AiModel[]
    value: string | null
    isDisabled?: boolean
    onValueChange: (model: string) => void
}

const SUFFIX_SEPARATOR = ' · '

/** Lists the models of a provider. The chosen model stays in the list although the provider no longer names it. */
export const AiModelSelect: FC<AiModelSelectProps> = ({ models, value, isDisabled, onValueChange }) => {
    const t = useTranslations('pages.ai.modelSelect')

    const isUnlisted = value !== null && !models.some(({ id }) => id === value)
    const listedModels = isUnlisted ? [{ id: value, label: value, structured: null }, ...models] : models

    const getSuffix = (structured: AiModel['structured']) => {
        if (structured === null) return `${SUFFIX_SEPARATOR}${t('unverified')}`
        return structured ? '' : `${SUFFIX_SEPARATOR}${t('unsupported')}`
    }

    return (
        <OptionSelect
            aria-label={t('label')}
            className='w-80 max-w-full'
            options={listedModels.map(({ id, label, structured }) => ({
                value: id,
                label: `${label}${getSuffix(structured)}`,
                isDisabled: structured === false,
            }))}
            value={value ?? ''}
            placeholder={t('placeholder')}
            disabled={isDisabled}
            onValueChange={onValueChange}
        />
    )
}

'use client'

import { useTranslations } from 'next-intl'
import { type FC, type FormEvent, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { AI_GOAL_FORM_LIMIT, AI_GOAL_KINDS, type AiGoalInput, type AiGoalKind } from '@entities/rbms/ai-goal/ai-goal.schema'
import { CLEAR_LAMP_LABEL, CLEAR_LAMPS, type ClearLamp, MIN_CLEAR_LAMP } from '@shared/rbms/constants/clear-lamp'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { BusyButton } from '@shared/ui/busy-button'
import { OptionSelect } from '@shared/ui/option-select'

export type AiGoalFormProps = {
    tableId: string
    /** The mark of the difficulty table in front of a level. */
    symbol: string
    levels: readonly string[]
    /** Keys that a residual goal can aim at, or `undefined` while the profile is not known. */
    weaknessKeys: readonly string[] | undefined
    isSubmitting: boolean
    isFull: boolean
    onSubmit: (input: AiGoalInput) => void
}

const { COUNT_MAX, EX_RATE_MAX, TARGET_NPS_MAX, TARGET_NPS_MIN, TARGET_RESIDUAL_MAX, TARGET_RESIDUAL_MIN } = AI_GOAL_FORM_LIMIT
const GOAL_LAMPS = CLEAR_LAMPS.slice(CLEAR_LAMPS.indexOf(MIN_CLEAR_LAMP))
const DEFAULT_KIND = 'lamp_count_at_level' satisfies AiGoalKind
const DEFAULT_LAMP = 'Hard' satisfies ClearLamp
const DEFAULT_COUNT = '5'
const DEFAULT_EX_RATE = '90'
const DEFAULT_RESIDUAL_PERCENT = '-2'
const DEFAULT_NPS = '12'
const PERCENT_SCALE = 100
const MD5_PATTERN = /^[0-9a-f]{32}$/

const isWithin = (value: number, min: number, max: number) => value >= min && value <= max

/** Builds one goal of a fixed kind. The server checks it again against the table and the profile. */
export const AiGoalForm: FC<AiGoalFormProps> = ({ tableId, symbol, levels, weaknessKeys, isSubmitting, isFull, onSubmit }) => {
    const [kind, setKind] = useState<AiGoalKind>(DEFAULT_KIND)
    const [level, setLevel] = useState(levels[0] ?? '')
    const [lamp, setLamp] = useState<ClearLamp>(DEFAULT_LAMP)
    const [countText, setCountText] = useState(DEFAULT_COUNT)
    const [md5Text, setMd5Text] = useState('')
    const [exRateText, setExRateText] = useState(DEFAULT_EX_RATE)
    const [pickedKey, setPickedKey] = useState<string | null>(null)
    const [residualText, setResidualText] = useState(DEFAULT_RESIDUAL_PERCENT)
    const [npsText, setNpsText] = useState(DEFAULT_NPS)

    const t = useTranslations('pages.ai.goalForm')
    const getWeaknessLabel = useAiWeaknessLabel()
    const weaknessKey = weaknessKeys?.find((key) => key === pickedKey) ?? weaknessKeys?.[0]
    const hasLevel = kind === 'lamp_count_at_level' || kind === 'clear_all_level'

    const createInput = (): AiGoalInput | null => {
        if (kind === 'clear_all_level') return level === '' ? null : { kind, table: tableId, level }
        if (kind === 'lamp_count_at_level') {
            const count = Number.parseInt(countText, 10)
            return level !== '' && isWithin(count, 1, COUNT_MAX) ? { kind, table: tableId, level, lamp, count } : null
        }
        if (kind === 'ex_rate_on_chart') {
            const md5 = md5Text.trim().toLowerCase()
            const exRate = Number.parseFloat(exRateText)
            return MD5_PATTERN.test(md5) && exRate > 0 && exRate <= EX_RATE_MAX ? { kind, table: tableId, md5, ex_rate: exRate } : null
        }
        if (kind === 'weakness_residual') {
            const targetResidual = Number.parseFloat(residualText) / PERCENT_SCALE
            return weaknessKey !== undefined && isWithin(targetResidual, TARGET_RESIDUAL_MIN, TARGET_RESIDUAL_MAX)
                ? { kind, table: tableId, key: weaknessKey, target_residual: targetResidual }
                : null
        }
        const targetNps = Number.parseFloat(npsText)
        return isWithin(targetNps, TARGET_NPS_MIN, TARGET_NPS_MAX) ? { kind, table: tableId, target_nps: targetNps } : null
    }
    const input = createInput()

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (input !== null && !isSubmitting && !isFull) onSubmit(input)
    }

    return (
        <form aria-label={t('ariaLabel')} noValidate className='flex flex-wrap items-center gap-2' onSubmit={handleSubmit}>
            <OptionSelect
                aria-label={t('kind')}
                className='w-56 max-w-full'
                options={AI_GOAL_KINDS.map((value) => ({ value, label: t(`goalKind.${value}`) }))}
                value={kind}
                onValueChange={setKind}
            />
            {hasLevel ? (
                <OptionSelect
                    aria-label={t('level')}
                    className='w-24'
                    options={levels.map((value) => ({ value, label: `${symbol}${value}` }))}
                    value={level}
                    onValueChange={setLevel}
                />
            ) : null}
            {kind === 'lamp_count_at_level' ? (
                <>
                    <OptionSelect
                        aria-label={t('lamp')}
                        className='w-44'
                        options={GOAL_LAMPS.map((value) => ({ value, label: t('lampOrAbove', { lamp: CLEAR_LAMP_LABEL[value] }) }))}
                        value={lamp}
                        onValueChange={setLamp}
                    />
                    <Input
                        aria-label={t('count')}
                        inputMode='numeric'
                        className='w-20'
                        value={countText}
                        onChange={(event) => setCountText(event.target.value)}
                    />
                </>
            ) : null}
            {kind === 'ex_rate_on_chart' ? (
                <>
                    <Input
                        aria-label={t('md5')}
                        autoComplete='off'
                        className='w-72 max-w-full font-mono'
                        placeholder={t('md5Placeholder')}
                        value={md5Text}
                        onChange={(event) => setMd5Text(event.target.value)}
                    />
                    <Input
                        aria-label={t('exRate')}
                        inputMode='decimal'
                        className='w-20'
                        value={exRateText}
                        onChange={(event) => setExRateText(event.target.value)}
                    />
                </>
            ) : null}
            {kind === 'weakness_residual' && weaknessKeys?.length === 0 ? (
                <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('noWeaknessKeys')}</p>
            ) : null}
            {kind === 'weakness_residual' && weaknessKeys !== undefined && weaknessKey !== undefined ? (
                <>
                    <OptionSelect
                        aria-label={t('weaknessKey')}
                        className='w-52 max-w-full'
                        options={weaknessKeys.map((value) => ({ value, label: getWeaknessLabel(value) }))}
                        value={weaknessKey}
                        onValueChange={setPickedKey}
                    />
                    <Input
                        aria-label={t('targetResidual', { min: TARGET_RESIDUAL_MIN * PERCENT_SCALE, max: TARGET_RESIDUAL_MAX * PERCENT_SCALE })}
                        className='w-20'
                        value={residualText}
                        onChange={(event) => setResidualText(event.target.value)}
                    />
                </>
            ) : null}
            {kind === 'density_limit' ? (
                <Input
                    aria-label={t('targetNps', { min: TARGET_NPS_MIN, max: TARGET_NPS_MAX })}
                    inputMode='decimal'
                    className='w-20'
                    value={npsText}
                    onChange={(event) => setNpsText(event.target.value)}
                />
            ) : null}
            <BusyButton type='submit' size='default' isBusy={isSubmitting} disabled={input === null || isFull}>
                {t('submit')}
            </BusyButton>
        </form>
    )
}

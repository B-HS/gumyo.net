'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import { useCreateAiPracticeFolder, usePreviewAiPracticeFolder } from '@entities/rbms/ai-recommend/ai-recommend.query'
import { aiPracticeFolderQueryOptions } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import { AI_PRACTICE_FORM_LIMIT, type AiPracticeFolder, type AiPracticeSource } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { getAiDataNeed } from '@entities/rbms/ai/ai.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiChartCandidateList } from '@features/rbms/ai/ai-chart-candidate-list'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { Link } from '@shared/i18n/navigation'
import { AI_PATTERN_TAGS, type AiPatternTag } from '@shared/rbms/constants/ai-weakness'
import { FOLDERS_PATH } from '@shared/rbms/constants/route'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { BusyButton } from '@shared/ui/busy-button'
import { formatCount } from '@shared/ui/format-count'
import { OptionSelect } from '@shared/ui/option-select'
import { Section } from '@shared/ui/section'

export type AiPracticeFolderPanelProps = {
    /** The weakness of a link from the profile. The panel starts with it. Give it as the `key` too. */
    initialFocusKey: string | null
}

const SOURCES = ['recommend', 'tag', 'weakness'] as const satisfies readonly AiPracticeSource['source'][]
const DEFAULT_TAG = 'trill' satisfies AiPatternTag

type Source = (typeof SOURCES)[number]

/** Makes a practice folder from the charts to try next, a pattern or a weakness. The AI orders them as a preview, and nothing is made before the player confirms it. */
export const AiPracticeFolderPanel: FC<AiPracticeFolderPanelProps> = ({ initialFocusKey }) => {
    const [source, setSource] = useState<Source>(initialFocusKey === null ? 'recommend' : 'weakness')
    const [tag, setTag] = useState<AiPatternTag>(DEFAULT_TAG)
    const [pickedFocusKey, setPickedFocusKey] = useState(initialFocusKey)

    const t = useTranslations('ai.practiceFolder')
    const tAi = useTranslations('pages.ai')
    const getWeaknessLabel = useAiWeaknessLabel()
    const profile = useQuery({ ...aiProfileQueryOptions(), enabled: source === 'weakness' })
    const preview = usePreviewAiPracticeFolder()
    const create = useCreateAiPracticeFolder()

    const profileKeys = (profile.data?.weaknesses ?? []).filter(({ selectable_for_folder }) => selectable_for_folder).map(({ key }) => key)
    const focusKeys = pickedFocusKey === null || profileKeys.includes(pickedFocusKey) ? profileKeys : [pickedFocusKey, ...profileKeys]
    const focusKey = pickedFocusKey ?? focusKeys[0]
    const isFocusMissing = source === 'weakness' && focusKey === undefined

    const input: AiPracticeSource = {
        source,
        ...(source === 'tag' && { tag }),
        ...(source === 'weakness' && { focus_key: focusKey }),
    }
    const practice = useQuery({ ...aiPracticeFolderQueryOptions(input), enabled: !isFocusMissing })
    const need = getAiDataNeed(practice.error)

    const resetAnswers = () => {
        preview.reset()
        create.reset()
    }

    const renderPreview = (
        { candidates, folders }: AiPracticeFolder,
        { name_suffix, description, items }: NonNullable<AiPracticeFolder['ai']>['output'],
    ) => {
        const charts = items.flatMap(({ md5, memo }) =>
            candidates.filter((candidate) => candidate.md5 === md5).map((candidate) => ({ ...candidate, memo })),
        )
        if (charts.length === 0) return null

        const handleCreate = () => create.mutate({ ...input, name_suffix, description, items: charts.map(({ md5, memo }) => ({ md5, memo })) })

        return (
            <div className='flex flex-col gap-2'>
                <p className='text-xs leading-5 font-medium break-keep'>
                    {AI_PRACTICE_FORM_LIMIT.NAME_PREFIX}
                    {name_suffix}
                </p>
                {description ? <p className='text-xs leading-5 break-keep text-muted-foreground'>{description}</p> : null}
                <AiChartCandidateList
                    label={t('previewLabel')}
                    symbol=''
                    candidates={charts}
                    renderExtra={({ memo }) => (memo ? <p className='text-xs leading-5 break-keep'>{memo}</p> : null)}
                />
                <div className='flex flex-wrap items-center gap-2'>
                    <BusyButton type='button' isBusy={create.isPending} disabled={!folders.can_create} onClick={handleCreate}>
                        {t('create')}
                    </BusyButton>
                    {create.data === undefined ? null : (
                        <Button asChild variant='outline' size='sm'>
                            <Link href={`${FOLDERS_PATH}/${encodeURIComponent(create.data.folder_id)}`}>{t('openFolder')}</Link>
                        </Button>
                    )}
                </div>
            </div>
        )
    }

    const renderContent = (view: AiPracticeFolder) => {
        const { candidates, folders, notice } = view
        const answer = preview.data ?? view.ai

        return (
            <>
                <p className='text-2xs leading-4 break-keep text-muted-foreground'>
                    {t('info', {
                        candidates: candidates.length,
                        used: formatCount(folders.used),
                        limit: formatCount(folders.limit),
                        prefix: AI_PRACTICE_FORM_LIMIT.NAME_PREFIX,
                    })}
                </p>
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                {folders.can_create ? null : (
                    <p role='alert' className='text-xs leading-5 break-keep text-destructive'>
                        {t('full', { limit: folders.limit })}
                    </p>
                )}
                <AiInterpretSection
                    label={t('aiLabel')}
                    meta={answer}
                    isPending={preview.isPending}
                    error={preview.error}
                    isBlocked={notice !== null || !folders.can_create}
                    onInterpret={() => preview.mutate(input)}>
                    {answer === null ? null : renderPreview(view, answer.output)}
                </AiInterpretSection>
            </>
        )
    }

    const renderStatus = () => {
        if (isFocusMissing)
            return profile.data === undefined ? (
                <AiPanelStatus query={profile} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            ) : (
                <p className='text-xs leading-5 break-keep text-muted-foreground'>{t('weaknessEmpty')}</p>
            )

        return need === null ? (
            <AiPanelStatus query={practice} loadingLabel={t('loading')} errorTitle={t('loadError')} />
        ) : (
            <AiDataNotice need={need} />
        )
    }

    return (
        <Section title={t('title')} contentClassName='gap-4 p-3.5'>
            <div className='flex flex-wrap items-center gap-2'>
                <OptionSelect
                    aria-label={t('sourceLabel')}
                    className='w-56 max-w-full'
                    options={SOURCES.map((value) => ({ value, label: t(`source.${value}`) }))}
                    value={source}
                    onValueChange={(value) => {
                        setSource(value)
                        resetAnswers()
                    }}
                />
                {source === 'tag' ? (
                    <OptionSelect
                        aria-label={t('tagLabel')}
                        className='w-52 max-w-full'
                        options={AI_PATTERN_TAGS.map((value) => ({ value, label: tAi(`patternTag.${value}`) }))}
                        value={tag}
                        onValueChange={(value) => {
                            setTag(value)
                            resetAnswers()
                        }}
                    />
                ) : null}
                {source === 'weakness' && focusKey !== undefined ? (
                    <OptionSelect
                        aria-label={t('weaknessLabel')}
                        className='w-60 max-w-full'
                        options={focusKeys.map((value) => ({ value, label: getWeaknessLabel(value) }))}
                        value={focusKey}
                        onValueChange={(value) => {
                            setPickedFocusKey(value)
                            resetAnswers()
                        }}
                    />
                ) : null}
            </div>
            {renderStatus()}
            {practice.data === undefined || isFocusMissing ? null : renderContent(practice.data)}
        </Section>
    )
}

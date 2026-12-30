'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoTag } from '@entities/memo/tag/tag-list'
import { hasTag, isSameTag } from '@entities/memo/tag/tag-name'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import type { MemoTagsView } from '@shared/memo/lib/memo-route'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type TagFilterProps = { view: MemoTagsView; tags: readonly MemoTag[]; onChange: (view: MemoTagsView) => void }

type TagMode = 'all' | 'any'

const SEVERAL = 2

/** A press on a tag takes it in, the next one leaves its memos out, and the one after that lets go of it. */
const pressTag = (view: MemoTagsView, name: string): MemoTagsView => {
    const isOther = (tag: string) => !isSameTag(tag, name)
    if (hasTag(view.names, name)) return { ...view, names: view.names.filter(isOther), excluded: [...view.excluded, name] }
    if (hasTag(view.excluded, name)) return { ...view, excluded: view.excluded.filter(isOther) }
    return { ...view, names: [...view.names, name] }
}

/** The tags above a list of tagged memos. */
export const TagFilter: FC<TagFilterProps> = ({ view, tags, onChange }) => {
    const t = useTranslations('memo')

    const modes = [
        { value: 'all', label: t('tagModeAll') },
        { value: 'any', label: t('tagModeAny') },
    ] as const satisfies readonly { value: TagMode; label: string }[]

    return (
        <div data-slot='tag-filter' className='flex shrink-0 flex-col gap-2 border-b border-border bg-muted/20 px-3.5 py-2'>
            <ScrollFrame className='max-h-24'>
                <ul aria-label={t('tags')} className='flex flex-wrap gap-1.5 pointer-coarse:gap-2.5'>
                    {tags.map(({ name }) => {
                        const isChosen = hasTag(view.names, name)
                        const isExcluded = hasTag(view.excluded, name)

                        return (
                            <li key={name} className='flex max-w-full min-w-0'>
                                <button
                                    type='button'
                                    aria-pressed={isChosen || isExcluded}
                                    aria-label={isExcluded ? t('tagExcluded', { name }) : `#${name}`}
                                    onClick={() => onChange(pressTag(view, name))}
                                    className={cn(
                                        badgeVariants({ variant: isChosen ? 'default' : 'outline' }),
                                        'relative min-w-0 outline-none focus-visible:border-ring',
                                        isExcluded && 'text-muted-foreground line-through',
                                        COARSE_POINTER_TOUCH_TARGET,
                                    )}>
                                    <span className='truncate leading-normal'>#{name}</span>
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </ScrollFrame>
            {view.names.length >= SEVERAL ? (
                <SegmentedControl
                    aria-label={t('tagMode')}
                    options={modes}
                    value={view.isAny ? 'any' : 'all'}
                    onChange={(mode) => onChange({ ...view, isAny: mode === 'any' })}
                    className='self-start'
                />
            ) : null}
        </div>
    )
}

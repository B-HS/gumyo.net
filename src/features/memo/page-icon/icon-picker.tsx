'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import type { BodyColor } from '@entities/memo/body/body-style'
import type { MemoIcon } from '@entities/memo/page/page.schema'
import { ColorRow } from '@features/memo/body-style/color-row'
import { EMOJI_GROUPS } from '@features/memo/page-icon/emoji.constant'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { PAGE_SYMBOL_NAMES } from '@features/memo/page-icon/page-symbol.constant'
import { PictureChoice } from '@features/memo/page-icon/picture-choice'
import { readFirstLetter } from '@shared/lib/read-first-letter'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type IconPickerProps = { icon: MemoIcon | null; onChange: (icon: MemoIcon) => void }

const EMOJI_GROUP_NAMES = ['objects', 'faces', 'nature', 'food', 'activities', 'places'] as const
const CELL_CLASS = 'size-9 [content-visibility:auto]'
const IS_PICTURE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u

/** Emoji, symbols and own pictures for a page. The field takes every other emoji from the keyboard of the system. */
export const IconPicker: FC<IconPickerProps> = ({ icon, onChange }) => {
    const [kind, setKind] = useState<MemoIcon['type']>(icon?.type ?? 'emoji')
    const [color, setColor] = useState<BodyColor | null>(icon?.type === 'symbol' ? (icon.color ?? null) : null)

    const t = useTranslations('memo')

    const handleTyping = (text: string) => {
        const letter = readFirstLetter(text)
        if (letter !== null && IS_PICTURE.test(letter)) onChange({ type: 'emoji', value: letter })
    }

    const handleColorChange = (next: BodyColor | null) => {
        setColor(next)
        if (icon?.type === 'symbol') onChange({ type: 'symbol', name: icon.name, color: next ?? undefined })
    }

    const renderEmoji = () => (
        <>
            <Input
                aria-label={t('icon.typed')}
                placeholder={t('icon.typed')}
                value=''
                onChange={(event) => handleTyping(event.target.value)}
                className='max-md:text-base'
            />
            {EMOJI_GROUP_NAMES.map((group) => (
                <section key={group} aria-label={t(`icon.group.${group}`)} className='flex flex-col gap-1'>
                    <h3 className='text-2xs leading-4 text-muted-foreground'>{t(`icon.group.${group}`)}</h3>
                    <div className='grid grid-cols-[repeat(auto-fill,2.25rem)]'>
                        {EMOJI_GROUPS[group].map((value) => (
                            <Button
                                key={value}
                                type='button'
                                variant='ghost'
                                aria-label={value}
                                aria-pressed={icon?.type === 'emoji' && icon.value === value}
                                onClick={() => onChange({ type: 'emoji', value })}
                                className={cn(CELL_CLASS, 'p-0 text-lg aria-pressed:bg-foreground/8')}>
                                {value}
                            </Button>
                        ))}
                    </div>
                </section>
            ))}
        </>
    )

    const renderSymbols = () => (
        <>
            <ColorRow label={t('icon.color')} noneLabel={t('style.none')} value={color} onChange={handleColorChange} />
            <div className='grid grid-cols-[repeat(auto-fill,2.25rem)]'>
                {PAGE_SYMBOL_NAMES.map((name) => (
                    <Button
                        key={name}
                        type='button'
                        variant='ghost'
                        aria-label={t(`icon.symbol.${name}`)}
                        aria-pressed={icon?.type === 'symbol' && icon.name === name}
                        onClick={() => onChange({ type: 'symbol', name, color: color ?? undefined })}
                        className={cn(CELL_CLASS, 'p-0 aria-pressed:bg-foreground/8')}>
                        <PageIcon icon={{ type: 'symbol', name, color: color ?? undefined }} className='size-4' />
                    </Button>
                ))}
            </div>
        </>
    )

    return (
        <div data-slot='icon-picker' className='flex min-h-0 flex-1 flex-col gap-3'>
            <SegmentedControl
                aria-label={t('icon.kind')}
                options={[
                    { value: 'emoji', label: t('icon.emoji') },
                    { value: 'symbol', label: t('icon.symbolKind') },
                    { value: 'picture', label: t('icon.picture') },
                ]}
                value={kind}
                onChange={setKind}
                isFullWidth
            />
            <ScrollFrame className='flex-1' contentClassName='flex flex-col gap-3'>
                {kind === 'emoji' ? renderEmoji() : null}
                {kind === 'symbol' ? renderSymbols() : null}
                {kind === 'picture' ? <PictureChoice icon={icon} onChange={onChange} /> : null}
            </ScrollFrame>
        </div>
    )
}

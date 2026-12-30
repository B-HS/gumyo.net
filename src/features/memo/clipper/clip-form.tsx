'use client'

import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import type { ClipApi } from '@entities/memo/clip/clip.api'
import { clipStorage, QUICK_NOTES } from '@entities/memo/clip/clip-storage'
import type { CollectedPage } from '@entities/memo/clip/collect-page'
import { type ClipPlace, findClipPlace, saveClip } from '@entities/memo/clip/save-clip'
import { CLIP_PARTS, type ClipPart } from '@entities/memo/clip/write-clip'
import { openMemo } from '@features/memo/clipper/open-memo'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type Clip = { api: ClipApi; page: CollectedPage; places: readonly ClipPlace[]; placeId: string; known: readonly { id: string }[] }

type ClipFormProps = Clip & { onSave: (pageId: string) => void }

const INDENT = '\u2003'

/** Asks what of a page is kept, and where. */
export const ClipForm: FC<ClipFormProps> = ({ api, page, places, placeId: keptPlaceId, known, onSave }) => {
    const id = useId()
    const [title, setTitle] = useState(page.title.slice(0, TITLE_MAX_LENGTH))
    const [part, setPart] = useState<ClipPart>(page.selection === '' ? 'article' : 'selection')
    const [placeId, setPlaceId] = useState(keptPlaceId)
    const [note, setNote] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)

    const t = useTranslations('memo.clipper')
    const [knownNote] = known

    const placeOptions = [
        { value: QUICK_NOTES, label: t('quickNotes') },
        ...places.map((place) => ({ value: place.id, label: `${INDENT.repeat(place.depth)}${place.title || t('untitled')}` })),
    ]

    const handlePlaceChange = (nextId: string) => {
        setPlaceId(nextId)
        void clipStorage.keepPlace(nextId)
    }

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSaving) return
        setIsSaving(true)
        setHasFailed(false)
        try {
            onSave(await saveClip({ api, page, part, title: title.trim(), note, place: findClipPlace(places, placeId) }))
        } catch {
            setHasFailed(true)
            setIsSaving(false)
        }
    }

    return (
        <form onSubmit={(event) => void handleSubmit(event)} className='flex flex-col gap-4 p-4'>
            {knownNote === undefined ? null : (
                <div className='flex items-center justify-between gap-3 border border-border bg-muted/30 px-3 py-2'>
                    <p className='text-xs leading-normal text-muted-foreground'>{t('known')}</p>
                    <Button type='button' size='sm' variant='ghost' onClick={() => void openMemo(knownNote.id)}>
                        {t('open')}
                    </Button>
                </div>
            )}
            <FormField label={t('name')} htmlFor={`${id}-title`}>
                <Input id={`${id}-title`} value={title} maxLength={TITLE_MAX_LENGTH} onChange={(event) => setTitle(event.target.value)} />
            </FormField>
            <SegmentedControl
                aria-label={t('what')}
                options={CLIP_PARTS.map((value) => ({
                    value,
                    label: t(`part.${value}`),
                    isDisabled: value === 'selection' && page.selection === '',
                }))}
                value={part}
                onChange={setPart}
                isFullWidth
            />
            <FormField label={t('where')} htmlFor={`${id}-place`}>
                <OptionSelect id={`${id}-place`} value={placeId} options={placeOptions} onValueChange={handlePlaceChange} />
            </FormField>
            <FormField label={t('note')} htmlFor={`${id}-note`}>
                <Textarea id={`${id}-note`} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
            </FormField>
            <div className='flex items-center justify-between gap-3'>
                <p role='alert' className='text-xs leading-normal text-destructive'>
                    {hasFailed ? t('saveFailed') : null}
                </p>
                <BusyButton type='submit' size='sm' isBusy={isSaving} className='shrink-0'>
                    {t('save')}
                </BusyButton>
            </div>
        </form>
    )
}

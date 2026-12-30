'use client'

import { ImagePlus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { type FC, type KeyboardEvent, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { FieldDescription } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { PublicationSettings } from '@entities/memo/publication/publication.schema'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { BusyButton } from '@shared/ui/busy-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { FormField } from '@shared/ui/form-field'

type Preview = Pick<PublicationSettings, 'title' | 'description' | 'imageFileId'>
type PublishPreviewFieldsProps = { page: MemoPage; preview: Preview; onChange: (changes: Partial<Preview>) => void; className?: string }

const TITLE_MAX_LENGTH = 200
const DESCRIPTION_MAX_LENGTH = 500
const PICTURE_PX = 320

/** What an address shows when somebody puts it into a message. Without a choice that is what the page has itself. */
export const PublishPreviewFields: FC<PublishPreviewFieldsProps> = ({ page, preview, onChange, className }) => {
    const id = useId()
    const inputRef = useRef<HTMLInputElement>(null)
    const [title, setTitle] = useState(preview.title ?? '')
    const [description, setDescription] = useState(preview.description ?? '')
    const [isSending, setIsSending] = useState(false)

    const t = useTranslations('memo')
    const getName = usePageName()
    const { files } = useMemoStore()
    const { thumbnail, url } = useMemoFile(preview.imageFileId ?? '', preview.imageFileId !== null)
    const picture = preview.imageFileId === null ? null : (thumbnail ?? url)

    /** The hub takes no empty text. */
    const save = (name: 'title' | 'description', text: string) => {
        const next = text.trim() === '' ? null : text.trim()
        if (next !== preview[name]) onChange({ [name]: next })
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur()
    }

    /** The publication can only name a picture that the hub has. */
    const handlePick = async ([file]: readonly File[]) => {
        if (file === undefined) return
        setIsSending(true)
        try {
            const [added] = await files.add([file], { kind: 'image' })
            if (added !== undefined && (await files.waitForArrival(added.id))) onChange({ imageFileId: added.id })
            else toast.error(t('fileRefusedLarge'))
        } catch {
            toast.error(t('fileRefusedLarge'))
        } finally {
            setIsSending(false)
        }
    }

    return (
        <fieldset className={cn('flex flex-col gap-3', className)}>
            <legend className='sr-only'>{t('publishPreview')}</legend>
            <div className='flex flex-col gap-1'>
                <span aria-hidden='true' className='text-xs leading-4 font-medium'>
                    {t('publishPreview')}
                </span>
                <FieldDescription>{t('publishPreviewHint')}</FieldDescription>
            </div>
            <FormField label={t('publishPreviewTitle')} htmlFor={`${id}-title`}>
                <Input
                    id={`${id}-title`}
                    value={title}
                    maxLength={TITLE_MAX_LENGTH}
                    placeholder={getName(page)}
                    onChange={({ target }) => setTitle(target.value)}
                    onBlur={() => save('title', title)}
                    onKeyDown={handleKeyDown}
                />
            </FormField>
            <FormField label={t('publishPreviewDescription')} htmlFor={`${id}-description`}>
                <Input
                    id={`${id}-description`}
                    value={description}
                    maxLength={DESCRIPTION_MAX_LENGTH}
                    placeholder={t('publishPreviewDescriptionEmpty')}
                    onChange={({ target }) => setDescription(target.value)}
                    onBlur={() => save('description', description)}
                    onKeyDown={handleKeyDown}
                />
            </FormField>
            <div className='flex items-center gap-3'>
                {picture === null ? null : (
                    <Image
                        src={picture}
                        alt={t('publishPreviewPicture')}
                        width={PICTURE_PX}
                        height={PICTURE_PX}
                        unoptimized
                        className='h-16 w-28 shrink-0 border border-border object-cover'
                    />
                )}
                <FilePickerInput ref={inputRef} accept='image/*' onSelect={(picked) => void handlePick(picked)} />
                <BusyButton variant='outline' isBusy={isSending} onClick={() => inputRef.current?.click()}>
                    <ImagePlus aria-hidden='true' />
                    {t(preview.imageFileId === null ? 'publishPreviewPick' : 'publishPreviewPickOther')}
                </BusyButton>
                {preview.imageFileId === null ? null : (
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        aria-label={t('publishPreviewPictureRemove')}
                        onClick={() => onChange({ imageFileId: null })}>
                        <X aria-hidden='true' />
                    </Button>
                )}
            </div>
        </fieldset>
    )
}

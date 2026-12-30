'use client'

import { ImageUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import type { MemoIcon, MemoPage } from '@entities/memo/page/page.schema'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { readIconPicture } from '@features/memo/page-icon/read-icon-picture'
import { BusyButton } from '@shared/ui/busy-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'

type PictureChoiceProps = { icon: MemoIcon | null; onChange: (icon: MemoIcon) => void }

/** Every picture that is an icon somewhere, with the page that got it last. */
const listPictures = (pages: Iterable<MemoPage>) => {
    const sorted = [...pages].toSorted((left, right) => (left.updatedAt < right.updatedAt ? 1 : -1))
    const found = new Map<string, MemoPage>()
    sorted.forEach((page) => {
        if (page.icon?.type === 'picture' && !found.has(page.icon.data)) found.set(page.icon.data, page)
    })
    return [...found]
}

/** Takes a picture of the device as an icon, or one that another page has already. */
export const PictureChoice: FC<PictureChoiceProps> = ({ icon, onChange }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [isBusy, setIsBusy] = useState(false)

    const t = useTranslations('memo')
    const getName = usePageName()
    const { pages } = useMemoState()
    const pictures = listPictures(pages.values())

    const handleSelect = async ([file]: readonly File[]) => {
        if (file === undefined) return
        setIsBusy(true)
        try {
            onChange(await readIconPicture(file))
        } catch {
            toast.error(t('icon.pictureFailed'))
        } finally {
            setIsBusy(false)
        }
    }

    return (
        <>
            <div className='flex flex-col items-start gap-2'>
                <BusyButton
                    variant='outline'
                    size='sm'
                    isBusy={isBusy}
                    icon={<ImageUp aria-hidden='true' />}
                    onClick={() => inputRef.current?.click()}>
                    {t('icon.pictureChoose')}
                </BusyButton>
                <p className='text-2xs leading-4 text-muted-foreground'>{t('icon.pictureHint')}</p>
                <FilePickerInput
                    ref={inputRef}
                    accept='image/*'
                    aria-label={t('icon.pictureChoose')}
                    onSelect={(files) => void handleSelect(files)}
                />
            </div>
            {pictures.length === 0 ? null : (
                <section aria-label={t('icon.pictureUsed')} className='flex flex-col gap-1'>
                    <h3 className='text-2xs leading-4 text-muted-foreground'>{t('icon.pictureUsed')}</h3>
                    <div className='grid grid-cols-[repeat(auto-fill,2.25rem)]'>
                        {pictures.map(([data, page]) => (
                            <Button
                                key={data}
                                type='button'
                                variant='ghost'
                                aria-label={t('icon.pictureOf', { name: getName(page) })}
                                aria-pressed={icon?.type === 'picture' && icon.data === data}
                                onClick={() => onChange({ type: 'picture', data })}
                                className='size-9 p-0 [content-visibility:auto] aria-pressed:bg-foreground/8'>
                                <PageIcon icon={{ type: 'picture', data }} className='size-6' />
                            </Button>
                        ))}
                    </div>
                </section>
            )}
        </>
    )
}

'use client'

import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { createClipApi } from '@entities/memo/clip/clip.api'
import { clipStorage, QUICK_NOTES } from '@entities/memo/clip/clip-storage'
import { findClipPlace, listClipPlaces, readTab } from '@entities/memo/clip/save-clip'
import { type Clip, ClipForm } from '@features/memo/clipper/clip-form'
import { openMemo } from '@features/memo/clipper/open-memo'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getExtensionBrowser } from '@shared/memo/lib/extension-browser'
import { LoadingRegion } from '@shared/ui/loading-region'

type PopupState =
    | { status: 'loading' }
    | { status: 'no-token' }
    | { status: 'refused' }
    | { status: 'unreadable' }
    | { status: 'failed' }
    | { status: 'ready'; clip: Clip }
    | { status: 'saved'; pageId: string }

const isRefused = (error: unknown) => isApiError(error) && (error.status === HTTP_STATUS.UNAUTHORIZED || error.status === HTTP_STATUS.FORBIDDEN)

const loadClip = async (): Promise<PopupState> => {
    const { token, placeId } = await clipStorage.read()
    if (token === '') return { status: 'no-token' }
    const [tab] = await getExtensionBrowser().tabs.query({ active: true, currentWindow: true })
    const page = tab === undefined ? null : await readTab(tab)
    if (page === null) return { status: 'unreadable' }
    const api = createClipApi(token)
    try {
        const [folders, known] = await Promise.all([api.listFolders(), api.findKnown(page.url).catch(() => [])])
        const places = listClipPlaces(folders)
        return { status: 'ready', clip: { api, page, places, known, placeId: findClipPlace(places, placeId)?.id ?? QUICK_NOTES } }
    } catch (error) {
        return { status: isRefused(error) ? 'refused' : 'failed' }
    }
}

/** Opens from the button of the browser and saves the page that is on the screen. */
export const ClipperPopup: FC = () => {
    const [state, setState] = useState<PopupState>({ status: 'loading' })

    const t = useTranslations('memo.clipper')

    useEffect(() => {
        void loadClip().then(setState)
    }, [])

    const renderNotice = (text: string, action: string, onAct: () => void) => (
        <div className='flex flex-col items-start gap-3 p-4'>
            <p role='status' className='text-xs leading-relaxed'>
                {text}
            </p>
            <Button type='button' size='sm' variant='outline' onClick={onAct}>
                {action}
            </Button>
        </div>
    )

    const openOptions = () => void getExtensionBrowser().runtime.openOptionsPage()
    const retry = () => {
        setState({ status: 'loading' })
        void loadClip().then(setState)
    }

    const renderState = () => {
        switch (state.status) {
            case 'loading':
                return <LoadingRegion label={t('loading')} className='m-4 h-48 bg-muted/30' />
            case 'no-token':
                return renderNotice(t('noToken'), t('openOptions'), openOptions)
            case 'refused':
                return renderNotice(t('refused'), t('openOptions'), openOptions)
            case 'unreadable':
                return <p className='p-4 text-xs leading-relaxed'>{t('unreadable')}</p>
            case 'failed':
                return renderNotice(t('failed'), t('retry'), retry)
            case 'saved':
                return (
                    <div className='flex items-center justify-between gap-3 p-4'>
                        <p role='status' className='flex items-center gap-2 text-xs leading-normal'>
                            <Check aria-hidden='true' className='size-4 shrink-0' />
                            {t('saved')}
                        </p>
                        <Button type='button' size='sm' variant='outline' onClick={() => void openMemo(state.pageId)}>
                            {t('open')}
                        </Button>
                    </div>
                )
            default:
                return <ClipForm {...state.clip} onSave={(pageId) => setState({ status: 'saved', pageId })} />
        }
    }

    return (
        <main data-slot='clipper' className='w-90 bg-background text-foreground'>
            <h1 className='border-b border-border bg-sidebar px-4 py-3 font-mono text-xs leading-none font-semibold'>{t('title')}</h1>
            {renderState()}
        </main>
    )
}

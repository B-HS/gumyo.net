'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect, useState } from 'react'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { getPageSize, openPdf, type OpenedPdf } from '@entities/memo/file/open-pdf'
import { PdfPageView } from '@features/memo/pdf/pdf-page-view'
import { LoadingRegion } from '@shared/ui/loading-region'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type PdfViewProps = { fileId: string; name: string }

type Size = { width: number; height: number }
type Shown = { pdf: OpenedPdf; sizes: readonly Size[] }

/** All pages of a PDF, one below the other. Its list has no tags of a list, because those in the text of a memo have numbers. */
export const PdfView: FC<PdfViewProps> = ({ fileId, name }) => {
    const [shown, setShown] = useState<Shown | null>(null)
    const [hasFailed, setHasFailed] = useState(false)

    const t = useTranslations('memo')
    const { files } = useMemoStore()

    useEffect(() => {
        const work: { isStopped: boolean; pdf: OpenedPdf | null } = { isStopped: false, pdf: null }
        const open = async () => {
            const pdf = await openPdf(new Uint8Array(await (await files.readContent(fileId)).arrayBuffer()))
            if (work.isStopped) return pdf.close()
            work.pdf = pdf
            const sizes = await Promise.all(
                Array.from({ length: pdf.pageCount }, async (_, index) => getPageSize(await pdf.document.getPage(index + 1))),
            )
            if (!work.isStopped) setShown({ pdf, sizes })
        }
        open().catch(() => {
            if (!work.isStopped) setHasFailed(true)
        })
        return () => {
            work.isStopped = true
            work.pdf?.close()
        }
    }, [files, fileId])

    if (hasFailed)
        return <p className='w-full border border-border bg-card px-3 py-2 text-xs leading-normal text-muted-foreground'>{t('pdfFailed')}</p>
    if (shown === null) return <LoadingRegion label={t('fileLoading')} className='h-24 w-full border border-border bg-muted/30' />

    return (
        <div className='w-full border border-border bg-muted/30 print:hidden'>
            <ScrollFrame
                role='list'
                aria-label={name}
                tabIndex={0}
                className='max-h-160'
                viewportClassName='overscroll-contain'
                contentClassName='flex flex-col gap-3 p-3'>
                {shown.sizes.map((size, index) => (
                    <div key={index} role='listitem'>
                        <PdfPageView label={t('pdfPage', { page: index + 1 })} pdf={shown.pdf} source={index} {...size} />
                    </div>
                ))}
            </ScrollFrame>
            <p className='border-t border-border bg-card px-3 py-1.5 font-mono text-2xs leading-normal text-muted-foreground tabular-nums'>
                {t('pdfPageCount', { count: shown.pdf.pageCount })}
            </p>
        </div>
    )
}

import { Button } from '@sharpening/core/components/button'
import { getArticle } from '@entities/article/article.repo'
import { MarkViewed } from '@features/article/mark-viewed'
import { BookmarkButton } from '@features/common/bookmark-button'
import { Document } from '@features/common/document'
import { RevalidateButton } from '@features/common/revalidate-button'
import { VENDOR_LABEL } from '@lib/constants'
import { formatKstDate } from '@lib/date'
import { renderContent } from '@lib/render/content'
import { decodeEntities, getHostname } from '@lib/utils'
import { ExternalLink } from 'lucide-react'
import { notFound } from 'next/navigation'

export const revalidate = 600

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params
    const article = await getArticle(Number(id))
    if (!article) notFound()

    const originalHtml = await renderContent(article.contentOriginal)

    return (
        <Document
            title={decodeEntities(article.titleOriginal)}
            keywords={article.keywords}
            meta={
                <>
                    {article.vendor && <span className='font-medium text-foreground'>{VENDOR_LABEL[article.vendor]}</span>}
                    <span className='truncate'>{getHostname(article.url)}</span>
                    {article.publishedAt && <time className='font-mono tabular-nums'>{formatKstDate(article.publishedAt)}</time>}
                </>
            }
            actions={
                <>
                    <Button asChild variant='ghost' size='bar'>
                        <a href={article.url} target='_blank' rel='noopener noreferrer'>
                            <ExternalLink />
                            <span className='max-sm:sr-only'>원문 보기</span>
                        </a>
                    </Button>
                    <BookmarkButton targetType='article' targetId={article.id} />
                    <RevalidateButton path={`/article/${article.id}`} />
                </>
            }>
            <MarkViewed articleId={article.id} />
            {originalHtml ? (
                <div className='prose max-w-none min-w-0' dangerouslySetInnerHTML={{ __html: originalHtml }} />
            ) : (
                <p className='text-muted-foreground'>본문이 없습니다.</p>
            )}
        </Document>
    )
}

export default Page

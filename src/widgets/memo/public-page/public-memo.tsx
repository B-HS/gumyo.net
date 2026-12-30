import { ChevronRight, FileText } from 'lucide-react'
import { createTranslator } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { PublicPage } from '@entities/memo/publication/public-page.schema'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { CoverColor, CoverPicture } from '@features/memo/page-look/cover-frame'
import { PaperFrame } from '@features/memo/page-look/paper-frame'
import { getTextScale } from '@features/memo/page-look/text-scale'
import { listHeadings } from '@features/memo/public-body/list-headings'
import { PublicBody, PublicContents } from '@features/memo/public-body/public-body'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { createPublicFileUrl, createPublicHref } from '@shared/memo/lib/public-address'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { Timestamp } from '@shared/ui/timestamp'
import { PublicDatabase } from '@widgets/memo/public-page/public-database.client'
import { PublicEmbedFrame } from '@widgets/memo/public-page/public-embed-frame.client'
import { PublicMemoFrame } from '@widgets/memo/public-page/public-memo-frame.client'
import { PublicRowProperties } from '@widgets/memo/public-page/public-row-properties.client'
import { PublicVisit } from '@widgets/memo/public-page/public-visit.client'

const CONTENTS_FROM = 3

type PublicMemoProps = {
    page: PublicPage
    /** Another site shows it. */
    isEmbedded?: boolean
}

/** A published memo, database or row as visitors see it. */
export const PublicMemo: FC<PublicMemoProps> = async ({ page, isEmbedded = false }) => {
    const { site, id, kind, title, icon, cover, style, content, views, sources, row, path, children, updatedAt } = page
    const locale = await getMemoLocale()
    const t = createTranslator({ locale, messages: MEMO_CATALOGS[locale], namespace: 'memo' })

    const headings = listHeadings(content)
    const hasContents = headings.length >= CONTENTS_FROM
    const name = title || t('nameless')
    const createHref = (pageId: string) => createPublicHref(site.slug, pageId === site.rootId ? null : pageId)

    const labels = {
        unnamed: t('nameless'),
        file: t('blockCard.file'),
        picture: t('blockCard.image'),
        drawing: t('blockCard.drawing'),
        video: t('blockCard.video'),
        audio: t('blockCard.audio'),
        contents: t('publicContents'),
        getCheckbox: (text: string) => t('checked', { text: text || t('checkedEmpty') }),
    }

    /** The views that stand in the place of a link to a database. */
    const renderViews = (blockId: string) => {
        const shown = views.filter((view) => view.blockId === blockId)
        return shown.length === 0 ? null : <PublicDatabase slug={site.slug} views={shown} all={views} sources={sources} isInText />
    }

    const isWide = style?.isWide === true

    const renderCover = () => {
        if (cover === null || cover.type === 'url') return null
        if (cover.type === 'color') return <CoverColor color={cover.color} />
        return <CoverPicture source={createPublicFileUrl(site.slug, cover.fileId)} offset={cover.offset} />
    }

    const renderHead = () => (
        <header className='flex flex-col gap-2'>
            <PageIcon icon={icon} className='size-9' />
            <h1 className='text-xl leading-snug font-semibold tracking-tight wrap-anywhere md:text-2xl'>{name}</h1>
            <p className='flex items-center gap-1.5 text-2xs leading-normal text-muted-foreground'>
                {t('lastEdited')}
                <Timestamp value={updatedAt} />
            </p>
        </header>
    )

    const renderChildren = () =>
        children.length === 0 ? null : (
            <nav aria-label={t('publicChildren')} className='mt-4 flex flex-col gap-2 print:hidden'>
                <h2 className='text-xs leading-5 font-semibold'>{t('publicChildren')}</h2>
                <ul className='border-x border-t border-border bg-card'>
                    {children.map((child) => (
                        <li key={child.id} className='border-b border-border'>
                            <a
                                href={createHref(child.id)}
                                className='flex min-h-9 items-center gap-2 px-3 py-1.5 text-xs leading-5 hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                                <PageIcon icon={child.icon} fallback={FileText} className='size-3.5 text-muted-foreground' />
                                <span className='min-w-0 wrap-anywhere'>{child.title || t('nameless')}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
        )

    const renderDatabase = () => (
        <div className='flex min-w-0 flex-1 flex-col'>
            {renderCover()}
            <div className='px-4 pt-6 pb-4 md:px-8 md:pt-8'>{renderHead()}</div>
            <PublicDatabase slug={site.slug} views={views.filter(({ blockId }) => blockId === null)} all={views} sources={sources} />
            {children.length === 0 ? null : <div className='w-full max-w-3xl px-4 pb-6 md:px-8'>{renderChildren()}</div>}
        </div>
    )

    const renderText = () => (
        <PaperFrame style={style} scale={getTextScale({ isSmall: style?.isSmall === true })}>
            {renderCover()}
            <div className={cn('mx-auto flex w-full flex-1 justify-center gap-8 px-4 py-6 md:px-8 md:py-10', !isWide && 'max-w-5xl')}>
                <article className={cn('flex w-full min-w-0 flex-col gap-4', !isWide && 'max-w-3xl')}>
                    {renderHead()}
                    {row == null || sources[0] === undefined ? null : <PublicRowProperties slug={site.slug} row={row} source={sources[0]} />}
                    {hasContents ? (
                        <details className='memo-details border border-border bg-card px-3 py-1.5 text-xs leading-6 lg:hidden print:hidden'>
                            <summary>
                                <ChevronRight aria-hidden='true' />
                                {t('publicContents')}
                            </summary>
                            <PublicContents headings={headings} label={t('publicContents')} />
                        </details>
                    ) : null}
                    <PublicBody nodes={content} slug={site.slug} headings={headings} labels={labels} renderViews={renderViews} />
                    {renderChildren()}
                </article>
                {hasContents ? (
                    <aside className='sticky top-20 hidden max-h-[calc(100dvh-6rem)] w-52 shrink-0 flex-col self-start border-s border-border lg:flex print:hidden'>
                        <ScrollFrame contentClassName='ps-4'>
                            <PublicContents headings={headings} label={t('publicContents')} />
                        </ScrollFrame>
                    </aside>
                ) : null}
            </div>
        </PaperFrame>
    )

    const visitedId = id === site.rootId ? null : id
    const main = (
        <>
            <PublicVisit slug={site.slug} pageId={visitedId} />
            {kind === 'database' ? renderDatabase() : renderText()}
        </>
    )
    if (isEmbedded)
        return (
            <PublicEmbedFrame slug={site.slug} pageId={visitedId} theme={site.theme}>
                {main}
            </PublicEmbedFrame>
        )
    return (
        <PublicMemoFrame slug={site.slug} name={site.title || t('nameless')} theme={site.theme} allowsDuplicate={site.allowsDuplicate}>
            {path.length > 0 && id !== site.rootId ? (
                <div className='flex h-sub-bar shrink-0 items-center px-4 border-b border-border bg-card print:hidden'>
                    <PageBarTrail
                        label={t('publicPath')}
                        items={[...path.map((item) => ({ label: item.title || t('nameless'), href: createHref(item.id) })), { label: name }]}
                        className='max-md:flex'
                    />
                </div>
            ) : null}
            {main}
        </PublicMemoFrame>
    )
}

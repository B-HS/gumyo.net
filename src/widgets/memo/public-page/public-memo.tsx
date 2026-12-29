import { ChevronRight, FileText } from 'lucide-react'
import { createTranslator } from 'next-intl'
import type { FC } from 'react'
import type { PublicPage } from '@entities/memo/publication/public-page.schema'
import { listHeadings } from '@features/memo/public-body/list-headings'
import { PublicBody, PublicContents } from '@features/memo/public-body/public-body'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { createPublicHref } from '@shared/memo/lib/public-address'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Timestamp } from '@shared/ui/timestamp'
import { PublicMemoFrame } from '@widgets/memo/public-page/public-memo-frame.client'

const CONTENTS_FROM = 3

/** A published memo as visitors see it. */
export const PublicMemo: FC<{ page: PublicPage }> = async ({ page: { site, id, title, content, path, children, updatedAt } }) => {
    const locale = await getMemoLocale()
    const t = createTranslator({ locale, messages: MEMO_CATALOGS[locale], namespace: 'memo' })

    const headings = listHeadings(content)
    const hasContents = headings.length >= CONTENTS_FROM
    const name = title || t('nameless')
    const createHref = (pageId: string) => createPublicHref(site.slug, pageId === site.rootId ? null : pageId)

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
            <div className='mx-auto flex w-full max-w-5xl flex-1 justify-center gap-8 px-4 py-6 md:px-8 md:py-10'>
                <article className='flex w-full max-w-3xl min-w-0 flex-col gap-4'>
                    <header className='flex flex-col gap-2'>
                        <h1 className='text-xl leading-snug font-semibold tracking-tight wrap-anywhere md:text-2xl'>{name}</h1>
                        <p className='flex items-center gap-1.5 text-2xs leading-normal text-muted-foreground'>
                            {t('lastEdited')}
                            <Timestamp value={updatedAt} />
                        </p>
                    </header>
                    {hasContents ? (
                        <details className='memo-details border border-border bg-card px-3 py-1.5 text-xs leading-6 lg:hidden print:hidden'>
                            <summary>
                                <ChevronRight aria-hidden='true' />
                                {t('publicContents')}
                            </summary>
                            <PublicContents headings={headings} label={t('publicContents')} />
                        </details>
                    ) : null}
                    <PublicBody
                        nodes={content}
                        slug={site.slug}
                        headings={headings}
                        labels={{
                            unnamed: t('nameless'),
                            file: t('blockCard.file'),
                            picture: t('blockCard.image'),
                            drawing: t('blockCard.drawing'),
                            video: t('blockCard.video'),
                            audio: t('blockCard.audio'),
                            contents: t('publicContents'),
                            getCheckbox: (text) => t('checked', { text: text || t('checkedEmpty') }),
                        }}
                    />
                    {children.length > 0 ? (
                        <nav aria-label={t('publicChildren')} className='mt-4 flex flex-col gap-2 print:hidden'>
                            <h2 className='text-xs leading-5 font-semibold'>{t('publicChildren')}</h2>
                            <ul className='border-x border-t border-border bg-card'>
                                {children.map((child) => (
                                    <li key={child.id} className='border-b border-border'>
                                        <a
                                            href={createHref(child.id)}
                                            className='flex min-h-9 items-center gap-2 px-3 py-1.5 text-xs leading-5 hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                                            <FileText aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                            <span className='min-w-0 wrap-anywhere'>{child.title || t('nameless')}</span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ) : null}
                </article>
                {hasContents ? (
                    <aside className='sticky top-20 hidden max-h-[calc(100dvh-6rem)] w-52 shrink-0 self-start overflow-y-auto border-s border-border ps-4 lg:block print:hidden'>
                        <PublicContents headings={headings} label={t('publicContents')} />
                    </aside>
                ) : null}
            </div>
        </PublicMemoFrame>
    )
}

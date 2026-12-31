'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { Bookmark } from 'lucide-react'
import { NextIntlClientProvider, useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { hubArticleApi } from '@entities/hub-article/hub-article.api'
import { bookmarkedArticlesQueryOptions } from '@entities/hub-article/hub-article.query'
import type { Locale } from '@shared/i18n/locale'
import { isSafeLinkUrl } from '@shared/lib/is-safe-link-url'
import { sourceLabel } from '@shared/lib/source-label'
import en from '@shared/messages/article-picker/en.json'
import ja from '@shared/messages/article-picker/ja.json'
import ko from '@shared/messages/article-picker/ko.json'
import { ChoiceList } from '@shared/ui/choice-list'
import { InfiniteListEnd } from '@shared/ui/infinite-list-end'
import { LoadError } from '@shared/ui/load-error'

/** An article as it stands in a text from then on, whatever becomes of the bookmark. */
export type QuotedArticle = { url: string; title: string; description: string | null }

type ArticlePickerDialogProps = {
    /** The sites do not have its sentences, since not all of them have messages. */
    locale: Locale
    onPick: (article: QuotedArticle) => void
    onClose: () => void
    onCloseAutoFocus?: (event: Event) => void
}

const CATALOGS = { ko, en, ja }
const TIME_ZONE = 'Asia/Seoul'

const readArticle = async (articleId: number): Promise<QuotedArticle> => {
    const [{ url, title, content }, { summarizeArticle }] = await Promise.all([
        hubArticleApi.read(articleId),
        import('@entities/hub-article/summarize-article'),
    ])
    if (!isSafeLinkUrl(url)) throw new Error('The article has no address to link to')
    return { url, title, description: summarizeArticle(content) }
}

const ArticlePickerContent: FC<Omit<ArticlePickerDialogProps, 'locale'>> = ({ onPick, onClose, onCloseAutoFocus }) => {
    const [text, setText] = useState('')
    const [isPicking, setIsPicking] = useState(false)

    const t = useTranslations('articlePicker')
    const locale = useLocale()
    const { data, isPending, isError, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, refetch } =
        useInfiniteQuery(bookmarkedArticlesQueryOptions())

    const words = text.trim().toLocaleLowerCase()
    const articles = (data?.pages.flatMap((page) => page.articles) ?? []).map((article) => ({ ...article, source: sourceLabel(article.sourceValue) }))
    const found = articles.filter(({ title, source }) => `${title} ${source}`.toLocaleLowerCase().includes(words))
    const isSearchingOn = found.length === 0 && hasNextPage && !isFetchNextPageError

    const formatDay = (value: string | null) =>
        value === null ? undefined : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: TIME_ZONE }).format(new Date(value))

    const pick = async (articleId: number) => {
        setIsPicking(true)
        try {
            onPick(await readArticle(articleId))
            onClose()
        } catch {
            toast.error(t('failed'))
            setIsPicking(false)
        }
    }

    const renderEnd = () => {
        if (isPending || (articles.length === 0 && !hasNextPage)) return null
        const getStatus = () => {
            if (isFetchNextPageError) return 'error'
            return isFetchingNextPage ? 'loading' : 'idle'
        }
        return (
            <InfiniteListEnd
                status={getStatus()}
                hasMore={hasNextPage}
                isAutoLoaded
                labels={{
                    more: t('more'),
                    loading: t('loading'),
                    loadingName: t('loading'),
                    end: t('end'),
                    errorTitle: t('moreFailed'),
                    errorDescription: t('loadHint'),
                    retry: t('retry'),
                }}
                onLoadMore={async () => {
                    await fetchNextPage()
                }}
            />
        )
    }

    return (
        <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent data-slot='article-picker-dialog' onCloseAutoFocus={onCloseAutoFocus}>
                <DialogHeader>
                    <DialogTitle>{t('title')}</DialogTitle>
                    <DialogDescription>{t('description')}</DialogDescription>
                </DialogHeader>
                {isError && data === undefined ? (
                    <LoadError title={t('loadFailed')} description={t('loadHint')} retryLabel={t('retry')} onRetry={() => refetch()} />
                ) : (
                    <ChoiceList
                        label={t('search')}
                        text={text}
                        onTextChange={setText}
                        choices={found.map(({ id, title, source, publishedAt }) => ({
                            id: String(id),
                            title,
                            detail: [source, formatDay(publishedAt)].filter(Boolean).join(', '),
                            icon: <Bookmark aria-hidden='true' />,
                        }))}
                        isLoading={isPending || isSearchingOn}
                        emptyText={t(articles.length === 0 ? 'empty' : 'none')}
                        isDisabled={isPicking}
                        onChoose={(id) => void pick(Number(id))}
                        end={renderEnd()}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}

/** Finds one of the articles that the user has bookmarked in trend, and hands over what a text needs to quote it. */
export const ArticlePickerDialog: FC<ArticlePickerDialogProps> = ({ locale, ...props }) => (
    <NextIntlClientProvider locale={locale} messages={CATALOGS[locale]} timeZone={TIME_ZONE}>
        <ArticlePickerContent {...props} />
    </NextIntlClientProvider>
)

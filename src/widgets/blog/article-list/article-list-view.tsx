import type { FC } from 'react'
import { ArticleCategoryBar } from '@features/blog/article-list/article-category-bar.client'
import { ArticleConditionBar } from '@features/blog/article-list/article-condition-bar'
import { ArticleFilterRail } from '@features/blog/article-list/article-filter-rail'
import { ArticleLedgerRow } from '@features/blog/article-list/article-ledger-row'
import {
    ARTICLE_KEYWORD_MAX_LENGTH,
    ARTICLE_LIST_PARAM,
    ARTICLE_NOTICE_PARAM_VALUE,
    ARTICLE_SEARCH_PLACEHOLDER,
} from '@features/blog/article-list/article-list.constant'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { buildArticleListResetHref } from '@features/blog/article-list/build-article-list-reset-href'
import { BlogPageBar } from '@features/blog/page-bar/blog-page-bar'
import { isArticleListIndexable } from '@features/blog/seo/article-list-metadata'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import { CountText } from '@shared/ui/count-text'
import { PageNav } from '@shared/ui/page-nav'
import { SearchForm } from '@shared/ui/search-form'
import { SiteMain } from '@shared/ui/site-main'
import { ArticleListEmpty } from '@widgets/blog/article-list/article-list-empty.client'
import {
    ARTICLE_LIST_FRAME_CLASS,
    ARTICLE_LIST_LEDGER_LABEL,
    ARTICLE_LIST_PAGE_BAR,
    ARTICLE_LIST_RESULT_AREA_CLASS,
} from '@widgets/blog/article-list/article-list-page.constant'
import { ArticleSearchLimited } from '@widgets/blog/article-list/article-search-limited.client'
import { ArticleStatusMenuCell } from '@widgets/blog/article-list/article-status-menu-cell.client'
import type { ArticleList } from '@widgets/blog/article-list/load-article-list'

type ArticleListViewProps = { list: ArticleList }

export const ArticleListView: FC<ArticleListViewProps> = ({ list: { query, categories, tags, result, scopeTotal, adminCounts, hasConditions } }) => {
    const filters = { query, categories, tags }
    const categoryRel = isArticleListIndexable(query) ? undefined : 'nofollow'
    const searchForm = (
        <SearchForm
            action={ARTICLE_LIST_PATH}
            name={ARTICLE_LIST_PARAM.KEYWORD}
            defaultValue={query.keyword ?? ''}
            keptParams={{
                [ARTICLE_LIST_PARAM.CATEGORY]: query.categoryId === undefined ? undefined : String(query.categoryId),
                [ARTICLE_LIST_PARAM.TAGS]: query.tagIds.join(','),
                [ARTICLE_LIST_PARAM.KEYWORD]: undefined,
                [ARTICLE_LIST_PARAM.NOTICE]: query.isNoticeOnly ? ARTICLE_NOTICE_PARAM_VALUE : undefined,
                [ARTICLE_LIST_PARAM.STATUS]: query.status,
            }}
            maxLength={ARTICLE_KEYWORD_MAX_LENGTH}
            formLabel='글 검색'
            inputLabel='글 검색어'
            placeholder={ARTICLE_SEARCH_PLACEHOLDER}
            submitLabel='검색'
        />
    )

    const renderResult = () => {
        if (!result) return <ArticleSearchLimited />
        if (result.data.length === 0) return <ArticleListEmpty kind='no-match' resetHref={buildArticleListResetHref(query.status)} />

        return (
            <ul aria-label={`${ARTICLE_LIST_LEDGER_LABEL} ${query.page}페이지`} className='-mb-px flex flex-col'>
                {result.data.map((post) => (
                    <ArticleLedgerRow key={post.postId} post={post} />
                ))}
            </ul>
        )
    }

    return (
        <SiteMain data-page='article-list' className={ARTICLE_LIST_FRAME_CLASS}>
            <BlogPageBar
                eyebrow={ARTICLE_LIST_PAGE_BAR.EYEBROW}
                title={ARTICLE_LIST_PAGE_BAR.TITLE}
                count={<CountText value={scopeTotal} unit={ARTICLE_LIST_PAGE_BAR.COUNT_UNIT} />}
                endSlot={<ArticleStatusMenuCell query={query} serverCounts={adminCounts} />}
            />
            {scopeTotal === 0 ? (
                <ArticleListEmpty kind='no-posts' status={query.status} isAdmin={adminCounts !== undefined} />
            ) : (
                <div className='flex flex-1 flex-col lg:flex-row'>
                    <ArticleFilterRail {...filters} categoryRel={categoryRel} />
                    <div className='flex min-w-0 flex-1 flex-col'>
                        <ArticleCategoryBar {...filters} categoryRel={categoryRel} className='lg:hidden'>
                            {searchForm}
                        </ArticleCategoryBar>
                        <div className='hidden h-9 shrink-0 items-stretch border-b border-border bg-card lg:flex'>{searchForm}</div>
                        {hasConditions ? <ArticleConditionBar {...filters} total={result?.pagination.total} /> : null}
                        <div className={ARTICLE_LIST_RESULT_AREA_CLASS}>{renderResult()}</div>
                        {result ? (
                            <PageNav
                                hasEdgeLinks
                                page={query.page}
                                totalPages={result.pagination.totalPages}
                                getHref={(page) => buildArticleListHref({ ...query, page })}
                                prefetch={false}
                                labels={PAGE_NAV_TEXT.ko}
                                leading={<CountText label='총' value={result.pagination.total} unit='편' />}
                            />
                        ) : null}
                    </div>
                </div>
            )}
        </SiteMain>
    )
}

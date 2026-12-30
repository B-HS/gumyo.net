import { FileText, LogIn, PenLine, SearchX } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { Board, PostPage } from '@entities/trip/community/community.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { getBoardLabel } from '@features/trip/community/get-board-label'
import { PostList } from '@features/trip/community/post-list'
import { getPathname, Link } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { createSearch } from '@shared/lib/search-params'
import { PAGE_PARAM, SEARCH_QUERY_MAX_LENGTH, SEARCH_QUERY_PARAM } from '@shared/trip/constants/community'
import { BOARDS_PATH, LOGIN_PATH } from '@shared/trip/constants/route'
import { BarButton } from '@shared/ui/bar-button'
import { FilterBar } from '@shared/ui/filter-bar'
import { PageNav } from '@shared/ui/page-nav'
import { SearchForm } from '@shared/ui/search-form'

const PAGE_LABEL = '{page}'

export type BoardListProps = {
    board: Pick<Board, 'key' | 'name' | 'description'>
    posts: PostPage
    query: string
    isSignedIn: boolean
}

export const BoardList: FC<BoardListProps> = ({ board, posts: { data, pagination }, query, isSignedIn }) => {
    const t = useTranslations('community')
    const tBoards = useTranslations('community.boards')
    const tUi = useTranslations('ui')
    const locale = useLocale()

    const { name, description } = getBoardLabel(tBoards, board)
    const boardPath = `${BOARDS_PATH}/${board.key}`
    const writePath = `${boardPath}/new`
    const hasQuery = query.length > 0
    const getPageHref = (page: number) => `${boardPath}${createSearch({ [SEARCH_QUERY_PARAM]: query, [PAGE_PARAM]: page })}`

    return (
        <PageFrame
            title={name}
            description={description}
            scrollKey={getPageHref(pagination.page)}
            end={
                isSignedIn ? (
                    <BarButton label={t('board.write')} icon={<PenLine />} tone='primary' href={writePath} linkComponent={Link} />
                ) : (
                    <BarButton
                        label={t('board.writeSignedOut')}
                        icon={<LogIn />}
                        href={createLoginHref(getPathname({ href: writePath, locale }), { loginPath: LOGIN_PATH })}
                        linkComponent={Link}
                    />
                )
            }
            toolbar={
                <FilterBar>
                    <SearchForm
                        action={getPathname({ href: boardPath, locale })}
                        name={SEARCH_QUERY_PARAM}
                        defaultValue={query}
                        maxLength={SEARCH_QUERY_MAX_LENGTH}
                        formLabel={t('search.submit')}
                        inputLabel={t('search.label')}
                        placeholder={t('search.placeholder')}
                        submitLabel={t('search.submit')}
                    />
                </FilterBar>
            }
            bottom={
                <PageNav
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    getHref={getPageHref}
                    linkComponent={Link}
                    leading={
                        pagination.total > 0 ? (
                            <p className='truncate text-2xs leading-normal text-muted-foreground'>{t('board.total', { count: pagination.total })}</p>
                        ) : null
                    }
                    labels={{
                        nav: tUi('pagination'),
                        previous: t('pagination.prev'),
                        previousShort: t('pagination.prev'),
                        next: tUi('next'),
                        nextShort: tUi('next'),
                        page: PAGE_LABEL,
                    }}
                />
            }>
            <PostList
                posts={data}
                label={name}
                headingTag='h2'
                empty={
                    hasQuery
                        ? {
                              size: 'page',
                              icon: <SearchX />,
                              title: t('search.empty'),
                              description: t('search.emptyDescription'),
                              action: (
                                  <Button asChild variant='outline' size='sm'>
                                      <Link href={boardPath}>{t('search.reset')}</Link>
                                  </Button>
                              ),
                          }
                        : { size: 'page', icon: <FileText />, title: t('empty.post') }
                }
            />
        </PageFrame>
    )
}

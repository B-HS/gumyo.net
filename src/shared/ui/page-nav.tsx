import type { FC, ReactNode } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import Link from 'next/link'
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from '@sharpening/core/components/pagination'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { clampPage, getPaginationItems } from '@shared/lib/pagination'
import { BottomBar, type BottomBarProps } from '@shared/ui/bottom-bar'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { PageNavLink } from '@shared/ui/page-nav-link'
import { RatioText } from '@shared/ui/ratio-text'

export type PageNavLabels = {
    nav: string
    first?: string
    previous: string
    previousShort: string
    next: string
    nextShort: string
    nextDisabled?: string
    last?: string
    page: string
    unit?: string
}

export type PageNavProps = {
    page: number
    totalPages: number
    labels: PageNavLabels
    leading?: ReactNode
    placement?: BottomBarProps['placement']
    hasEdgeLinks?: boolean
    isDisabled?: boolean
    prefetch?: boolean
    linkComponent?: LinkComponentType
    className?: string
} & ({ getHref: (page: number) => string } | { onPageChange: (page: number) => void })

const FIRST_PAGE = 1

const EDGE_ITEM_CLASS_NAME = 'hidden! sm:flex!'
const EDGE_CLASS_NAME = 'w-11 px-0!'
const STEP_CLASS_NAME = 'w-10 px-0! text-2xs sm:w-auto sm:min-w-20! sm:px-2.5!'
const NUMBER_ITEM_CLASS_NAME = 'hidden! @3xl/nav:flex!'

export const PageNav: FC<PageNavProps> = ({
    page,
    totalPages,
    labels,
    leading,
    placement,
    hasEdgeLinks = false,
    isDisabled = false,
    prefetch,
    linkComponent = Link,
    className,
    ...navigation
}) => {
    const currentPage = clampPage(page, totalPages)
    const isFirst = page <= FIRST_PAGE
    const isLast = page >= totalPages
    const hasNavigation = totalPages > FIRST_PAGE || (totalPages === FIRST_PAGE && !isFirst)
    const linkProps = { linkComponent, prefetch }

    const getTarget = (targetPage: number) => {
        const nextPage = clampPage(targetPage, totalPages)
        return 'getHref' in navigation ? { href: navigation.getHref(nextPage) } : { onSelect: () => navigation.onPageChange(nextPage) }
    }

    if (!hasNavigation && !leading) return null

    return (
        <div data-slot='page-nav' className={cn('@container/nav shrink-0', className)}>
            <BottomBar
                placement={placement}
                status={leading}
                actions={
                    totalPages >= FIRST_PAGE ? (
                        <>
                            {hasNavigation ? (
                                <Pagination variant='flush' aria-label={labels.nav}>
                                    <PaginationContent>
                                        {hasEdgeLinks && labels.first ? (
                                            <PageNavLink
                                                {...linkProps}
                                                target={getTarget(FIRST_PAGE)}
                                                label={labels.first}
                                                isDisabled={isDisabled || isFirst}
                                                itemClassName={EDGE_ITEM_CLASS_NAME}
                                                className={EDGE_CLASS_NAME}>
                                                <ChevronsLeft aria-hidden='true' className='size-3.5' />
                                            </PageNavLink>
                                        ) : null}
                                        <PageNavLink
                                            {...linkProps}
                                            target={getTarget(currentPage - 1)}
                                            label={labels.previous}
                                            rel='prev'
                                            isDisabled={isDisabled || isFirst}
                                            className={STEP_CLASS_NAME}>
                                            <ChevronLeft aria-hidden='true' className='size-3.5' />
                                            <span className='max-sm:hidden'>{labels.previousShort}</span>
                                        </PageNavLink>
                                        {getPaginationItems(page, totalPages).map((item) =>
                                            item.kind === 'page' ? (
                                                <PageNavLink
                                                    {...linkProps}
                                                    key={item.page}
                                                    target={getTarget(item.page)}
                                                    label={formatLabel(labels.page, { page: item.page })}
                                                    isActive={item.page === page}
                                                    isDisabled={isDisabled}
                                                    itemClassName={NUMBER_ITEM_CLASS_NAME}
                                                    className='w-auto'>
                                                    <span>{item.page}</span>
                                                </PageNavLink>
                                            ) : (
                                                <PaginationItem key={item.key} className={NUMBER_ITEM_CLASS_NAME}>
                                                    <PaginationEllipsis />
                                                </PaginationItem>
                                            ),
                                        )}
                                        <PageNavLink
                                            {...linkProps}
                                            target={getTarget(currentPage + 1)}
                                            label={isLast ? (labels.nextDisabled ?? labels.next) : labels.next}
                                            rel='next'
                                            isDisabled={isDisabled || isLast}
                                            className={STEP_CLASS_NAME}>
                                            <span className='max-sm:hidden'>{labels.nextShort}</span>
                                            <ChevronRight aria-hidden='true' className='size-3.5' />
                                        </PageNavLink>
                                        {hasEdgeLinks && labels.last ? (
                                            <PageNavLink
                                                {...linkProps}
                                                target={getTarget(totalPages)}
                                                label={labels.last}
                                                isDisabled={isDisabled || isLast}
                                                itemClassName={EDGE_ITEM_CLASS_NAME}
                                                className={EDGE_CLASS_NAME}>
                                                <ChevronsRight aria-hidden='true' className='size-3.5' />
                                            </PageNavLink>
                                        ) : null}
                                    </PaginationContent>
                                </Pagination>
                            ) : null}
                            <p
                                data-slot='page-nav-position'
                                className='flex min-w-10 shrink-0 items-center justify-center border-s border-border px-2.5 text-2xs text-muted-foreground sm:min-w-20'>
                                <RatioText value={page} total={totalPages} />
                                {labels.unit ? <span className='max-sm:hidden'>{labels.unit}</span> : null}
                            </p>
                        </>
                    ) : null
                }
            />
        </div>
    )
}

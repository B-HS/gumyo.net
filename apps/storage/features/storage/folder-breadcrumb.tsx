'use client'

import { Fragment, useEffect, useRef, type FC, type FocusEvent } from 'react'
import { CaretRightIcon } from '@phosphor-icons/react'
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@sharpening/core/components/breadcrumb'
import type { DriveFolderDetail } from '@entities/drive/type'
import { useT } from '@shared/provider/i18n-provider'
import { cn } from '@shared/util/utils'

type FolderBreadcrumbProps = {
    breadcrumb: DriveFolderDetail['breadcrumb']
    onNavigate: (folderId: string | null) => void
    className?: string
}

const CRUMB_LINK_CLASS = 'flex max-w-32 items-center px-1 focus-visible:-outline-offset-1'
const CRUMB_PAGE_CLASS = 'flex max-w-48 items-center px-1'
const CRUMB_TEXT_CLASS = 'truncate leading-normal'

const handleCrumbFocus = (event: FocusEvent<HTMLButtonElement>) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })

const FolderBreadcrumb: FC<FolderBreadcrumbProps> = ({ breadcrumb, onNavigate, className }) => {
    const navRef = useRef<HTMLElement>(null)
    const { t } = useT()

    const lastCrumbId = breadcrumb.at(-1)?.id ?? null

    useEffect(() => {
        const nav = navRef.current
        if (nav) nav.scrollLeft = nav.scrollWidth
    }, [lastCrumbId])

    return (
        <Breadcrumb
            ref={navRef}
            aria-label={t.breadcrumbLabel}
            className={cn(
                'flex items-stretch overflow-x-auto overflow-y-hidden px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                className,
            )}>
            <BreadcrumbList className='h-full flex-nowrap items-stretch gap-0.5 whitespace-nowrap'>
                <BreadcrumbItem className='items-stretch'>
                    {breadcrumb.length > 0 ? (
                        <BreadcrumbLink asChild>
                            <button type='button' onClick={() => onNavigate(null)} onFocus={handleCrumbFocus} className={CRUMB_LINK_CLASS}>
                                <span className={CRUMB_TEXT_CLASS}>{t.home}</span>
                            </button>
                        </BreadcrumbLink>
                    ) : (
                        <BreadcrumbPage className={CRUMB_PAGE_CLASS}>
                            <span className={CRUMB_TEXT_CLASS}>{t.home}</span>
                        </BreadcrumbPage>
                    )}
                </BreadcrumbItem>
                {breadcrumb.map((crumb, index) => (
                    <Fragment key={crumb.id}>
                        <BreadcrumbSeparator>
                            <CaretRightIcon />
                        </BreadcrumbSeparator>
                        <BreadcrumbItem className='items-stretch'>
                            {index < breadcrumb.length - 1 ? (
                                <BreadcrumbLink asChild>
                                    <button
                                        type='button'
                                        onClick={() => onNavigate(crumb.id)}
                                        onFocus={handleCrumbFocus}
                                        className={CRUMB_LINK_CLASS}>
                                        <span className={CRUMB_TEXT_CLASS}>{crumb.name}</span>
                                    </button>
                                </BreadcrumbLink>
                            ) : (
                                <BreadcrumbPage className={CRUMB_PAGE_CLASS}>
                                    <span className={CRUMB_TEXT_CLASS}>{crumb.name}</span>
                                </BreadcrumbPage>
                            )}
                        </BreadcrumbItem>
                    </Fragment>
                ))}
            </BreadcrumbList>
        </Breadcrumb>
    )
}

export { FolderBreadcrumb }

'use client'

import { useTranslations } from 'next-intl'
import { type FC, Fragment, useEffect, useRef } from 'react'
import { Breadcrumb, BreadcrumbList, BreadcrumbSeparator } from '@sharpening/core/components/breadcrumb'
import { cn } from '@sharpening/core/lib/cn'
import type { DriveFolder } from '@entities/drive/drive.type'
import { FolderCrumb, type FolderCrumbProps } from '@features/storage/folder-breadcrumb/folder-crumb'
import { BAR_SCROLL_CLASS } from '@shared/ui/bar-cell-class.constant'
import { revealFocusedCell } from '@shared/ui/cell-focus'

type FolderBreadcrumbProps = Pick<FolderCrumbProps, 'folderId' | 'canDrop' | 'onOpen'> & {
    /** Folders from the top level down to the open one, without the top level itself. */
    path: readonly Pick<DriveFolder, 'id' | 'name'>[]
    className?: string
}

/** Path of the open folder. It scrolls sideways when it is long, and shows its end first. Place it inside an `@container/content` element. */
export const FolderBreadcrumb: FC<FolderBreadcrumbProps> = ({ folderId, path, canDrop, onOpen, className }) => {
    const navRef = useRef<HTMLElement>(null)
    const t = useTranslations()

    const lastFolderId = path.at(-1)?.id

    useEffect(() => {
        const nav = navRef.current
        if (nav) nav.scrollLeft = nav.scrollWidth
    }, [lastFolderId])

    return (
        <Breadcrumb
            ref={navRef}
            aria-label={t('breadcrumbLabel')}
            onFocus={revealFocusedCell}
            className={cn('flex min-w-0 px-2', BAR_SCROLL_CLASS, className)}>
            <BreadcrumbList className='h-full flex-nowrap items-stretch gap-0.5 whitespace-nowrap'>
                <FolderCrumb folderId={null} name={t('ui.home')} isCurrent={folderId === null} canDrop={canDrop} onOpen={onOpen} />
                {path.map(({ id, name }) => (
                    <Fragment key={id}>
                        <BreadcrumbSeparator />
                        <FolderCrumb folderId={id} name={name} isCurrent={id === folderId} canDrop={canDrop} onOpen={onOpen} />
                    </Fragment>
                ))}
            </BreadcrumbList>
        </Breadcrumb>
    )
}

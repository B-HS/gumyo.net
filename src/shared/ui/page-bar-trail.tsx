import { Fragment, type FC } from 'react'
import Link from 'next/link'
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@sharpening/core/components/breadcrumb'
import { cn } from '@sharpening/core/lib/cn'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type PageBarTrailProps = {
    label: string
    items: readonly { label: string; href?: string }[]
    linkComponent?: LinkComponentType
    className?: string
}

export const PageBarTrail: FC<PageBarTrailProps> = ({ label, items, linkComponent: LinkComponent = Link, className }) => (
    <Breadcrumb data-slot='page-bar-trail' aria-label={label} className={cn('min-w-0 max-md:hidden', className)}>
        <BreadcrumbList className='flex-nowrap'>
            {items.map((item, index) => (
                <Fragment key={`${item.href ?? ''} ${item.label}`}>
                    {index > 0 ? <BreadcrumbSeparator /> : null}
                    <BreadcrumbItem className='min-w-0'>
                        {item.href ? (
                            <BreadcrumbLink asChild>
                                <LinkComponent href={item.href} className='truncate leading-normal'>
                                    {item.label}
                                </LinkComponent>
                            </BreadcrumbLink>
                        ) : (
                            <BreadcrumbPage className='truncate leading-normal'>{item.label}</BreadcrumbPage>
                        )}
                    </BreadcrumbItem>
                </Fragment>
            ))}
        </BreadcrumbList>
    </Breadcrumb>
)

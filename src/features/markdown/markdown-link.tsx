import Link from 'next/link'
import type { ComponentProps, FC } from 'react'
import { CornerLeftUp, Hash } from 'lucide-react'
import type { Element } from 'hast'
import { cn } from '@sharpening/core/lib/cn'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'

export type MarkdownLinkProps = ComponentProps<'a'> & { node?: Element; isExternal?: boolean }

const ICON_LINK_CLASS_NAME =
    'inline-flex align-middle text-muted-foreground no-underline transition-colors hover:text-foreground [&_svg]:block [&_svg]:shrink-0'
const INLINE_TOUCH_TARGET_CLASS_NAME = 'pointer-coarse:size-6 pointer-coarse:items-center pointer-coarse:justify-center'
const HIDDEN_UNTIL_HOVER_CLASS_NAME =
    'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 pointer-coarse:pointer-events-auto pointer-coarse:opacity-100'
const INTERNAL_PATH_PATTERN = /^\/(?!\/)/

export const MarkdownLink: FC<MarkdownLinkProps> = ({ node, isExternal = false, href, className, children, ...props }) => {
    if (node?.properties.dataHeadingLink === true) {
        return (
            <a
                href={href}
                aria-label={props['aria-label']}
                className={cn('relative ms-1.5', ICON_LINK_CLASS_NAME, COARSE_POINTER_TOUCH_TARGET, HIDDEN_UNTIL_HOVER_CLASS_NAME)}>
                <Hash className='size-3.5' aria-hidden='true' />
            </a>
        )
    }

    if (node && 'dataFootnoteBackref' in node.properties) {
        return (
            <a href={href} aria-label={props['aria-label']} className={cn('ms-1', ICON_LINK_CLASS_NAME, INLINE_TOUCH_TARGET_CLASS_NAME)}>
                <CornerLeftUp className='size-3' aria-hidden='true' />
            </a>
        )
    }

    if (!isExternal && href && INTERNAL_PATH_PATTERN.test(href)) {
        return (
            <Link {...props} href={href}>
                {children}
            </Link>
        )
    }

    return (
        <a
            {...props}
            href={href}
            className={cn(node?.properties.dataFootnoteRef === true && 'font-mono text-2xs leading-none tabular-nums', className)}>
            {children}
        </a>
    )
}

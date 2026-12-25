import type { FC } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { BOARD_PATHNAME, getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { createBoardPostNode, type BoardPostNodeInput } from '@features/iidx-rank/json-ld/board-post-node'
import { createBreadcrumbNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { JsonLdScript } from '@shared/ui/json-ld-script'

export type BoardPostJsonLdProps = Omit<BoardPostNodeInput, 'locale'>

export const BoardPostJsonLd: FC<BoardPostJsonLdProps> = ({ post, content, comments }) => {
    const t = useTranslations('navigation')
    const locale = useLocale()

    return (
        <JsonLdScript
            graph={[
                createBoardPostNode({ locale, post, content, comments }),
                createBreadcrumbNode({
                    items: [
                        { name: t('home'), url: getLocalizedUrl('iidx-rank', '/', { locale }) },
                        { name: t('board'), url: getLocalizedUrl('iidx-rank', BOARD_PATHNAME, { locale }) },
                        { name: post.title, url: getLocalizedUrl('iidx-rank', getBoardPostPathname(post.id), { locale }) },
                    ],
                }),
            ]}
        />
    )
}

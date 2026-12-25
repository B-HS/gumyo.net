import type { FC, ReactNode } from 'react'
import { PageBarEndCell, type PageBarEndPosition } from '@features/blog/page-bar/page-bar-end-cell'
import { PageBar, type PageBarProps } from '@shared/ui/page-bar'

type BlogPageBarProps = Omit<PageBarProps, 'end'> & {
    endActions?: readonly [ReactNode, ReactNode?, ReactNode?]
    endSlot?: ReactNode
}

const END_POSITIONS = ['last', 'second-last', 'third-last'] as const satisfies readonly PageBarEndPosition[]

const hasNode = (node: ReactNode) => node !== null && node !== undefined && node !== false

export const BlogPageBar: FC<BlogPageBarProps> = ({ endActions = [], endSlot, ...props }) => {
    const endCells = endActions
        .filter(hasNode)
        .map((node, index) => ({ node, position: END_POSITIONS[index] }))
        .toReversed()

    const end =
        endCells.length > 0 || hasNode(endSlot) ? (
            <>
                {endCells.map(({ node, position }) => (
                    <PageBarEndCell key={position} position={position}>
                        {node}
                    </PageBarEndCell>
                ))}
                {endSlot}
            </>
        ) : undefined

    return <PageBar {...props} end={end} />
}

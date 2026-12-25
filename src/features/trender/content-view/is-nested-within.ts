import { isValidElement, type PropsWithChildren, type ReactNode } from 'react'

const listChildren = (node: ReactNode): ReactNode[] => (isValidElement<PropsWithChildren>(node) ? [node.props.children].flat() : [])

/** Tells whether no element of the tree sits deeper than `maxDepth`. It walks level by level, so a tree of any depth is safe to check. */
export const isNestedWithin = (tree: ReactNode, maxDepth: number) => {
    let level = [tree]
    for (let depth = 0; depth <= maxDepth; depth += 1) {
        level = level.flatMap(listChildren)
        if (level.length === 0) return true
    }

    return false
}

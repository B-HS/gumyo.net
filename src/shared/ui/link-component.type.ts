import type { ComponentProps, ComponentType } from 'react'

type LinkComponentProps = Omit<ComponentProps<'a'>, 'href' | 'ref'> & {
    href: string
    prefetch?: boolean
    replace?: boolean
    scroll?: boolean
}

/**
 * Component that replaces `next/link` in a shared component.
 * `ElementType` does not work here, because `@react-three/fiber` adds its elements to the JSX types of React and their `children` make the props `never`.
 */
export type LinkComponentType = 'a' | ComponentType<LinkComponentProps>

import { mock } from 'bun:test'
import type { ComponentProps } from 'react'

const originalLink = { ...(await import('next/link')) }
const OriginalLink = originalLink.default

export const recordLinkProps = mock((props: ComponentProps<typeof OriginalLink>) => props)

mock.module('next/link', () => ({
    ...originalLink,
    default: (props: ComponentProps<typeof OriginalLink>) => <OriginalLink {...recordLinkProps(props)} />,
}))

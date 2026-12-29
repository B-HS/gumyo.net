import type { PublicNode } from '@entities/memo/publication/public-page.schema'

export const readText = ({ attrs }: PublicNode, name: string) => {
    const value = attrs?.[name]
    return typeof value === 'string' && value !== '' ? value : null
}

export const readNumber = ({ attrs }: PublicNode, name: string) => {
    const value = attrs?.[name]
    return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** The letters of a block with everything in it. */
export const readPlainText = ({ text, content = [] }: PublicNode): string => text ?? content.map(readPlainText).join('')

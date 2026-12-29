import type { MemoPerson } from '@entities/memo/access/access.schema'
import { USER_PATH } from '@shared/memo/constants/site'

/** Everybody who may see the page, in the addresses of the hub. */
export const EVERYBODY = 'all'

const MENTION = /\[@((?:\\.|[^\]\\])*)\]\(\/app\/u\/([^)\s]+)\)/g
const SPECIAL = /[[\]\\]/g
const ESCAPED = /\\(.)/g

export type Mentioned = Pick<MemoPerson, 'id' | 'name'>

export const createMentionHref = (userId: string) => `${USER_PATH}${userId}`

export const isMentionLink = (href: string) => href.startsWith(USER_PATH)

/** Writes the names after an `@` as the hub reads them. Longer names go first, because one may begin like another. */
export const encodeMentions = (text: string, people: readonly Mentioned[]) => {
    const names = [...new Map(people.filter(({ name }) => name !== '').map((person) => [person.name, person])).values()]
    const sorted = names.toSorted((left, right) => right.name.length - left.name.length)
    const encodeFrom = (rest: string): string => {
        const start = rest.indexOf('@')
        if (start === -1) return rest
        const after = rest.slice(start + 1)
        const person = sorted.find(({ name }) => after.startsWith(name))
        if (person === undefined) return `${rest.slice(0, start + 1)}${encodeFrom(after)}`
        const link = `[@${person.name.replaceAll(SPECIAL, '\\$&')}](${createMentionHref(person.id)})`
        return `${rest.slice(0, start)}${link}${encodeFrom(after.slice(person.name.length))}`
    }
    return encodeFrom(text)
}

/** Writes a comment as it was typed. The people come along, because some of them may not see the page anymore. */
export const decodeMentions = (text: string): { text: string; people: readonly Mentioned[] } => ({
    text: text.replaceAll(MENTION, (_match, name: string) => `@${name.replaceAll(ESCAPED, '$1')}`),
    people: [...text.matchAll(MENTION)].map(([, name = '', id = '']) => ({ id, name: name.replaceAll(ESCAPED, '$1') })),
})

/** The name that is being typed right before a place in a text. */
export const readMentionQuery = (text: string, caret: number) => {
    const found = /(?:^|\s)@([^\n@]{0,40})$/u.exec(text.slice(0, caret))?.[1]
    return found === undefined ? null : { text: found, from: caret - found.length - 1 }
}

/** The people whose name goes on like that, with those whose name begins so first. */
export const findMentioned = <Person extends Mentioned>(people: readonly Person[], query: string): readonly Person[] => {
    const text = query.toLowerCase()
    const isStart = ({ name }: Person) => name.toLowerCase().startsWith(text)
    const found = people.filter(({ name }) => name.toLowerCase().includes(text))
    return [...found.filter(isStart), ...found.filter((person) => !isStart(person))]
}

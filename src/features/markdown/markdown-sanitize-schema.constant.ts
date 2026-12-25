import { defaultSchema, type Schema } from 'hast-util-sanitize'

const { ancestors, attributes, tagNames } = defaultSchema
const DISALLOWED_TAG_NAMES = ['picture', 'source']
const EXTERNAL_LINK_TARGET = '_blank'
const EXTERNAL_LINK_REL = ['nofollow', 'noopener', 'noreferrer']

export const EXTERNAL_LINK_OPTIONS = { target: EXTERNAL_LINK_TARGET, rel: EXTERNAL_LINK_REL }

export const IMAGE_CLASS_NAMES = ['w-fit', 'mx-auto', 'border-0']

export const MARKDOWN_SANITIZE_SCHEMA: Schema = {
    ...defaultSchema,
    tagNames: [...(tagNames ?? []).filter((tagName) => !DISALLOWED_TAG_NAMES.includes(tagName)), 'caption'],
    ancestors: { ...ancestors, caption: ['table'] },
    attributes: {
        ...attributes,
        a: [...(attributes?.a ?? []), ['rel', ...EXTERNAL_LINK_REL], ['target', EXTERNAL_LINK_TARGET]],
        h2: [],
        img: [...(attributes?.img ?? []), 'loading', ['className', ...IMAGE_CLASS_NAMES]],
    },
}

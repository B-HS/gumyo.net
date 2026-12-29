const MARKDOWN_IMAGE_PATTERN = /!\[([^\]]*)\]\([^)]*\)/g

/** Leaves only the text of the images in an answer, because the address of an image could carry private data out. */
export const stripMarkdownImages = (content: string): string => {
    const stripped = content.replace(MARKDOWN_IMAGE_PATTERN, '$1')
    return stripped === content ? content : stripMarkdownImages(stripped)
}

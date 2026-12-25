import type { RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'

type ResolveImageSource = RichTextPolicy['resolveImageSource']

const HTML_MIME_TYPE = 'text/html'

const parsePastedHtml = (html: string) => new DOMParser().parseFromString(html, HTML_MIME_TYPE)

const resolvePastedSource = (image: HTMLImageElement, resolveImageSource: ResolveImageSource) => {
    const source = image.getAttribute('src') ?? ''
    const { origin } = window.location
    const url = URL.canParse(source, origin) ? new URL(source, origin) : null

    return (url?.origin === origin ? resolveImageSource(url.pathname) : null) ?? resolveImageSource(source)
}

/**
 * Tells whether pasted HTML leaves something in the document, so that an image file beside it on the clipboard is not uploaded as well.
 * @param html - HTML string from the clipboard
 */
export const hasPastedContent = (html: string, resolveImageSource: ResolveImageSource) => {
    const { body } = parsePastedHtml(html)
    const hasText = (body.textContent ?? '').trim() !== ''

    return hasText || [...body.querySelectorAll('img')].some((image) => resolvePastedSource(image, resolveImageSource) !== null)
}

/**
 * Removes images the policy does not allow and rewrites the kept ones to the source to store. An address of this site is tried as a path first.
 * HTML without images is returned untouched.
 * @param html - HTML string from the clipboard or a drop
 */
export const keepAllowedImages = (html: string, resolveImageSource: ResolveImageSource) => {
    const { body } = parsePastedHtml(html)
    const images = [...body.querySelectorAll('img')]

    if (images.length === 0) return html

    images.forEach((image) => {
        const source = resolvePastedSource(image, resolveImageSource)

        if (source === null) image.remove()
        else image.setAttribute('src', source)
    })

    return body.innerHTML
}

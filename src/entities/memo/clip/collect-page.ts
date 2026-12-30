export type CollectedPage = {
    title: string
    url: string
    /** What the user has chosen on the page, as HTML. Empty when nothing is chosen. */
    selection: string
    /** What the page is about, without its menus. */
    article: string
}

/** Runs inside the page that is saved, where nothing from outside of this function is there. */
export const collectPage = (): CollectedPage => {
    const LEFT_OUT =
        'script, style, noscript, template, nav, aside, footer, form, button, input, select, textarea, dialog, svg, canvas, [hidden], [aria-hidden="true"], [role="navigation"], [role="complementary"], [role="dialog"]'
    const HOLDERS = 'article, main, [role="main"], [itemprop="articleBody"]'
    const ENOUGH = 200

    const measure = (element: Element) =>
        [...element.querySelectorAll('p, li, pre, blockquote, td, h2, h3')].reduce((sum, { textContent }) => sum + textContent.trim().length, 0)

    const clean = (element: Element) => {
        const copy = element.cloneNode(true) as Element
        copy.querySelectorAll(LEFT_OUT).forEach((part) => part.remove())
        copy.querySelectorAll('img').forEach((picture) => {
            const late = picture.getAttribute('data-src') ?? picture.getAttribute('data-original')
            if (late !== null) picture.setAttribute('src', late)
        })
        copy.querySelectorAll('[href], [src]').forEach((part) =>
            ['href', 'src'].forEach((name) => {
                const address = part.getAttribute(name)
                if (address !== null && URL.canParse(address, document.baseURI)) part.setAttribute(name, new URL(address, document.baseURI).href)
            }),
        )
        return copy.innerHTML
    }

    /** Goes down as long as one part holds nearly all of the text. */
    const narrow = (element: Element): Element => {
        const whole = measure(element)
        const inner = [...element.children].find((child) => measure(child) >= whole * 0.8)
        return inner === undefined || whole < ENOUGH || ['P', 'UL', 'OL', 'TABLE', 'PRE', 'BLOCKQUOTE'].includes(inner.tagName)
            ? element
            : narrow(inner)
    }

    const readSelection = () => {
        const selection = window.getSelection()
        if (selection === null || selection.isCollapsed) return ''
        const holder = document.createElement('div')
        for (let index = 0; index < selection.rangeCount; index += 1) holder.append(selection.getRangeAt(index).cloneContents())
        return holder.textContent.trim() === '' && holder.querySelector('img') === null ? '' : clean(holder)
    }

    const largest = [...document.querySelectorAll(HOLDERS)].toSorted((left, right) => measure(right) - measure(left))[0]
    const article = largest !== undefined && measure(largest) >= ENOUGH ? largest : narrow(document.body)
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? ''
    const isSameSite = URL.canParse(canonical) && new URL(canonical).host === location.host && new URL(canonical).pathname !== '/'
    const title = document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? ''
    return {
        title: (title || document.title).trim(),
        url: isSameSite ? canonical : location.href,
        selection: readSelection(),
        article: clean(article),
    }
}

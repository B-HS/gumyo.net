const HORIZONTAL_OVERFLOW_TOLERANCE = 1

const preserveAncestorScroll = (element: HTMLElement) => {
    const positions: [HTMLElement, number][] = []
    for (let node = element.parentElement; node; node = node.parentElement) {
        if (node.scrollTop > 0) positions.push([node, node.scrollTop])
    }
    return () => positions.forEach(([node, scrollTop]) => (node.scrollTop = scrollTop))
}

export const fitIframeToContent = (iframe: HTMLIFrameElement) => {
    const body = iframe.contentDocument?.body
    const docEl = iframe.contentDocument?.documentElement
    if (!body || !docEl) return
    const restoreAncestorScroll = preserveAncestorScroll(iframe)
    iframe.style.transitionProperty = 'none'
    iframe.style.width = ''
    iframe.style.height = '0px'
    const containerWidth = iframe.clientWidth
    const naturalWidth = Math.max(body.scrollWidth, docEl.scrollWidth)
    if (naturalWidth > containerWidth + HORIZONTAL_OVERFLOW_TOLERANCE) {
        iframe.style.width = naturalWidth + 'px'
    }
    iframe.style.height = Math.max(body.scrollHeight, body.offsetHeight, docEl.scrollHeight, docEl.offsetHeight) + 'px'
    restoreAncestorScroll()
}

const SERVER_LACKS = [
    'window',
    'document',
    'location',
    'history',
    'screen',
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'matchMedia',
    'innerWidth',
    'innerHeight',
    'devicePixelRatio',
    'getComputedStyle',
    'getSelection',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'addEventListener',
    'removeEventListener',
    'Node',
    'Element',
    'HTMLElement',
    'SVGElement',
    'DOMParser',
    'MutationObserver',
    'IntersectionObserver',
    'ResizeObserver',
    'UIEvent',
    'MouseEvent',
    'PointerEvent',
    'KeyboardEvent',
    'TouchEvent',
    'DragEvent',
    'ClipboardEvent',
] as const

/** Runs something where the server does, without what only a browser has. It must be done when `run` returns. */
export const withoutBrowser = <T>(run: () => T): T => {
    const kept = SERVER_LACKS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const)
    kept.forEach(([name]) => Reflect.deleteProperty(globalThis, name))
    try {
        return run()
    } finally {
        kept.forEach(([name, descriptor]) => descriptor !== undefined && Object.defineProperty(globalThis, name, descriptor))
    }
}

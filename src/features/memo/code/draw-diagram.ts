import type { Mermaid } from 'mermaid'

const FAMILY = 'inherit'

const loading: { mermaid: Promise<Mermaid> | null } = { mermaid: null }

/** One file with every kind of diagram, so that the app does not have to know hundreds of parts. It leaves its name on the window. */
const load = async () => {
    await import('mermaid/dist/mermaid.min.js')
    const { mermaid } = window
    if (mermaid === undefined) throw new Error('mermaid did not load')
    return mermaid
}

const loadOnce = () => {
    loading.mermaid ??= load().catch((error: unknown) => {
        loading.mermaid = null
        throw error
    })
    return loading.mermaid
}

/** Draws a diagram from its code. The code can neither run scripts nor bring its own HTML. */
export const drawDiagram = async (id: string, code: string, isDark: boolean) => {
    const mermaid = await loadOnce()
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: isDark ? 'dark' : 'neutral', fontFamily: FAMILY })
    const { svg } = await mermaid.render(id, code)
    return svg
}

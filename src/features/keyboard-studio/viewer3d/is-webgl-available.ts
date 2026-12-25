let isAvailable: boolean | null = null

const checkWebgl = () => {
    try {
        const context = document.createElement('canvas').getContext('webgl2')
        context?.getExtension('WEBGL_lose_context')?.loseContext()
        return Boolean(context)
    } catch {
        return false
    }
}

/**
 * Checks once with a throwaway canvas whether the browser can draw with WebGL 2, and remembers the answer.
 */
export const isWebglAvailable = () => {
    isAvailable ??= checkWebgl()
    return isAvailable
}

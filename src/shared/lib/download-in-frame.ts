const FRAME_REMOVE_DELAY_MS = 60_000

export const downloadInFrame = (url: string) => {
    const frame = document.createElement('iframe')
    frame.hidden = true
    frame.src = url
    document.body.append(frame)
    setTimeout(() => frame.remove(), FRAME_REMOVE_DELAY_MS)
}

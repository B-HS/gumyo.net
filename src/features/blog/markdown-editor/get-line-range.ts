export const getLineRange = (text: string, position: number) => {
    const lineEnd = text.indexOf('\n', position)

    return { start: text.slice(0, position).lastIndexOf('\n') + 1, end: lineEnd === -1 ? text.length : lineEnd }
}

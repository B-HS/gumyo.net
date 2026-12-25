import type { MouseEvent } from 'react'

const PRIMARY_MOUSE_BUTTON = 0

export const isPlainLeftClick = ({ button, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent<HTMLAnchorElement>) =>
    button === PRIMARY_MOUSE_BUTTON && !metaKey && !ctrlKey && !shiftKey && !altKey

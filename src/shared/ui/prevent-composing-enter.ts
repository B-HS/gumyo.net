import type { KeyboardEvent } from 'react'
import { isConfirmEnter } from '@shared/lib/keyboard'

/** Keydown handler that stops the Enter that ends a Hangul or kana composition from submitting the form around the input. */
export const preventComposingEnter = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' && !isConfirmEnter(event)) event.preventDefault()
}

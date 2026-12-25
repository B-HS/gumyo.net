import type { KeyboardEvent } from 'react'

const COMPOSITION_KEY_CODE = 229

/** Tells whether Enter confirms the input. Safari ends a composition before the keydown, so only its key code still marks that Enter. */
export const isConfirmEnter = ({ key, keyCode, nativeEvent }: KeyboardEvent<HTMLElement>) =>
    key === 'Enter' && !nativeEvent.isComposing && keyCode !== COMPOSITION_KEY_CODE

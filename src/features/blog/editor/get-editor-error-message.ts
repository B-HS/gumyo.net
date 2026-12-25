import { EDITOR_ERROR_FALLBACK, EDITOR_ERROR_MESSAGE } from '@features/blog/editor/editor-error-message.constant'

const MESSAGE_BY_CODE = new Map<string, string>(Object.entries(EDITOR_ERROR_MESSAGE))

export const getEditorErrorMessage = (code: string) => MESSAGE_BY_CODE.get(code) ?? EDITOR_ERROR_FALLBACK

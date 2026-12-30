/**
 * Toasts of a copy button.
 * @param name - what is copied, such as `공개 주소`
 */
export const createCopyMessages = (name: string) => ({ success: `${name} 복사됨`, error: `${name} 복사 실패` })

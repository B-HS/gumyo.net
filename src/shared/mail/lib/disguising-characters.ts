const DISGUISING_CHARACTER_PATTERN = /(?![\u{200c}\u{200d}])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu

export const removeDisguisingCharacters = (text: string) => text.replace(DISGUISING_CHARACTER_PATTERN, '')

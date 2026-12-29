export const ZIP_SIGNATURE = { ENTRY: 0x04034b50, DIRECTORY: 0x02014b50, END: 0x06054b50, END_64: 0x06064b50, LOCATOR_64: 0x07064b50 } as const
export const ZIP_LENGTH = { ENTRY: 30, DIRECTORY: 46, END: 22, LOCATOR_64: 20, END_64: 56 } as const
export const ZIP_METHOD = { STORED: 0, DEFLATED: 8 } as const
/** Tells that the names are in UTF-8. */
export const ZIP_UTF_8_FLAG = 0x0800
export const DEFLATE_FORMAT = 'deflate-raw'

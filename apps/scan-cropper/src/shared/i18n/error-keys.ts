import type { ImageLoadErrorCode, ScanErrorCode } from '@shared/lib/errors'
import type { TranslationKey } from '@shared/i18n/messages/en'

export const IMAGE_LOAD_ERROR_KEY: Record<ImageLoadErrorCode, TranslationKey> = {
    'unsupported-format': 'errors.loadUnsupported',
    'too-large': 'errors.loadTooLarge',
    'decode-too-large': 'errors.loadDecodeTooLarge',
    unreadable: 'errors.loadUnreadable',
    'heic-failed': 'errors.loadHeicFailed',
    'tiff-failed': 'errors.loadTiffFailed',
    'svg-failed': 'errors.loadSvgFailed',
    'svgz-failed': 'errors.loadSvgzFailed',
    'tga-failed': 'errors.loadTgaFailed',
    'pnm-failed': 'errors.loadPnmFailed',
    'qoi-failed': 'errors.loadQoiFailed',
    'hdr-failed': 'errors.loadHdrFailed',
    'jxl-failed': 'errors.loadJxlFailed',
    'jp2-failed': 'errors.loadJp2Failed',
    'canvas-unavailable': 'errors.loadCanvas',
    'empty-image': 'errors.loadEmpty',
}

export const SCAN_ERROR_KEY: Record<ScanErrorCode, TranslationKey> = {
    'too-small': 'errors.scanTooSmall',
    'not-convex': 'errors.scanNotConvex',
    invalid: 'errors.scanInvalid',
}

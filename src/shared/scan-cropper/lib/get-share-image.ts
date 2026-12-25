import type { Locale } from '@shared/i18n/locale'
import type { SocialImage } from '@shared/lib/seo/create-page-metadata'
import { SHARE_IMAGE } from '@shared/scan-cropper/constants/site'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'

export const getShareImage = (locale: Locale): SocialImage => ({ ...SHARE_IMAGE, alt: SCAN_CROPPER_CATALOGS[locale].seo.ogAlt })

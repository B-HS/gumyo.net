import type { useTranslations } from 'next-intl'

export type ScanCropperMessageKey = Parameters<ReturnType<typeof useTranslations<never>>>[0]

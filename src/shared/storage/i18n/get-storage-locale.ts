import 'server-only'
import { getRequestLocale } from '@shared/i18n/get-request-locale'

export const getStorageLocale = () => getRequestLocale('storage')

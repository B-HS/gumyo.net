import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'
import { getStorageLocale } from '@shared/storage/i18n/get-storage-locale'
import { StorageNotFound } from '@widgets/storage/app-shell/storage-not-found.client'

export const generateMetadata = async () => ({ title: STORAGE_CATALOGS[await getStorageLocale()].notFoundTitle, robots: NO_INDEX_ROBOTS })

const NotFoundPage = () => <StorageNotFound />

export default NotFoundPage

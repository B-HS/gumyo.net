import { unstable_rethrow } from 'next/navigation'
import { connection } from 'next/server'
import { getWebResume } from '@entities/web-resume/web-resume.server'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'

const readLastModified = async () => {
    try {
        const { updatedAt } = await getWebResume()
        return { lastModified: updatedAt }
    } catch (error) {
        unstable_rethrow(error)
        console.error('[sitemap] 이력서의 수정 시각을 읽지 못했다', error)
        return {}
    }
}

const sitemap = async () => {
    await connection()

    return createSitemapEntries('resume', '/', await readLastModified())
}

export default sitemap

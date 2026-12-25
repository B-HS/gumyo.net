import { parsePostId } from '@entities/post/parse-post-id'
import { getPostDetail } from '@entities/post/post'
import { getArticleModifiedAt, getArticlePublishedAt, toArticleDescription } from '@features/blog/seo/article-metadata'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { HTTP_STATUS } from '@shared/constants/http-status'

export const revalidate = 300
export const generateStaticParams = () => []

const toYamlString = (value: string) => JSON.stringify(value)

const createNotFoundResponse = () =>
    new Response('Not Found', {
        status: HTTP_STATUS.NOT_FOUND,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' },
    })

export const GET = async (_request: Request, { params }: RouteContext<'/sites/blog/md/article/[id]'>) => {
    const postId = parsePostId((await params).id)
    if (postId === null) return createNotFoundResponse()

    const detail = await getPostDetail(postId)
    if (!detail) return createNotFoundResponse()

    const { post } = detail
    const url = getBlogUrl(createArticlePath(post.postId))
    const publishedAt = getArticlePublishedAt(post)
    const frontMatter = [
        '---',
        `title: ${toYamlString(post.title)}`,
        `description: ${toYamlString(toArticleDescription(post.excerpt))}`,
        `published: ${toYamlString(publishedAt)}`,
        `updated: ${toYamlString(getArticleModifiedAt({ publishedAt, updatedAt: post.updatedAt }))}`,
        `url: ${toYamlString(url)}`,
        `tags: [${post.tags.map(({ tag }) => toYamlString(tag)).join(', ')}]`,
        '---',
    ].join('\n')

    return new Response(`${frontMatter}\n\n# ${post.title}\n\n${post.description.trim()}\n`, {
        headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'X-Robots-Tag': 'noindex',
            'Link': `<${url}>; rel="canonical"`,
        },
    })
}

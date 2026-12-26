import { expect, test } from 'bun:test'
import { AI_TRAINING_CRAWLERS } from '@shared/lib/seo/ai-training-crawler.constant'

const NGINX_CONFIG = 'deploy/nginx/app.example.conf'
const CRAWLER_LINE = /map \$http_user_agent \$app_ai_user_agent \{[^}]*"~\*\(\?:([^)]+)\)"/

test('nginx 가 막는 학습용 크롤러의 이름이 robots.txt 와 같다', async () => {
    const names = CRAWLER_LINE.exec(await Bun.file(NGINX_CONFIG).text())?.[1]?.split('|')

    expect(names).toEqual(AI_TRAINING_CRAWLERS)
})

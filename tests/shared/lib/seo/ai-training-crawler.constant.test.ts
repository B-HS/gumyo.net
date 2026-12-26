import { expect, test } from 'bun:test'
import { AI_TRAINING_CRAWLERS } from '@shared/lib/seo/ai-training-crawler.constant'

const NGINX_CONFIG = 'deploy/nginx/app.example.conf'
const CRAWLER_MAP = /map \$http_user_agent \$app_ai_name \{([^}]*)\}/
const CRAWLER_LINE = /"~\*([^"]+)"/g

test('nginx 가 천천히 받는 학습용 크롤러의 이름이 robots.txt 와 같다', async () => {
    const lines = CRAWLER_MAP.exec(await Bun.file(NGINX_CONFIG).text())?.[1] ?? ''

    expect([...lines.matchAll(CRAWLER_LINE)].map(([, name]) => name)).toEqual(AI_TRAINING_CRAWLERS)
})

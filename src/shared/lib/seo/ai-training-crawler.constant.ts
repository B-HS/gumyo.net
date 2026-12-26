/**
 * Crawlers that collect text for training AI models. The ones that look for pages to cite in an answer are left out on purpose.
 * `deploy/nginx/app.example.conf` holds the same names to the same pace.
 */
export const AI_TRAINING_CRAWLERS = [
    'GPTBot',
    'ClaudeBot',
    'meta-externalagent',
    'CCBot',
    'Bytespider',
    'TikTokSpider',
    'Amazonbot',
    'Diffbot',
    'cohere-training-data-crawler',
    'MistralAI-Training',
]

export const AI_TRAINING_CRAWL_DELAY_SECONDS = 60

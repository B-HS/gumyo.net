/**
 * Crawlers that collect text for training AI models. The ones that look for pages to cite in an answer are left out on purpose.
 * `deploy/nginx/app.example.conf` turns away the same names.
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

/** Names that only robots.txt knows. Their owners crawl under the name of the search engine. */
export const AI_TRAINING_TOKENS = ['Google-Extended', 'Applebot-Extended']

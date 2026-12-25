import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const DEV_LOOPBACK_ORIGINS = ['127.0.0.1', '[::1]']

const nextConfig: NextConfig = {
    reactCompiler: true,
    output: 'standalone',
    poweredByHeader: false,
    agentRules: false,
    skipTrailingSlashRedirect: true,
    allowedDevOrigins: DEV_LOOPBACK_ORIGINS,
    htmlLimitedBots: /.*/,
    images: {
        deviceSizes: [640, 750, 828, 960, 1080, 1200, 1440, 1600, 1920, 2048, 2560, 3840],
        imageSizes: [32, 48, 64, 96, 128, 192, 256, 384],
        qualities: [75],
        formats: ['image/webp'],
    },
    experimental: {
        globalNotFound: true,
        serverActions: { bodySizeLimit: '2mb' },
    },
}

const withNextIntl = createNextIntlPlugin('./src/app/i18n/request.ts')

export default withNextIntl(nextConfig)

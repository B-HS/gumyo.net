import { resolve } from 'node:path'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import { OPTIMIZED_IMAGE_MAX_PIXELS } from './src/shared/constants/optimized-image'
import { PUBLIC_FILE_HOSTS } from './src/shared/constants/remote-image-hosts'

const { IMAGE_DEV_ORIGIN, TRIP_R2_PUBLIC_BASE_URL } = process.env
const DEV_LOOPBACK_ORIGINS = ['127.0.0.1', '[::1]']
const TRAILING_SLASHES = /\/+$/
const IMAGE_CACHE_MAX_BYTES = 512 * 1024 * 1024

const toImagePatterns = (baseUrl: string | undefined) => (baseUrl ? [new URL(`${baseUrl.replace(TRAILING_SLASHES, '')}/**`)] : [])

const nextConfig: NextConfig = {
    reactCompiler: true,
    output: 'standalone',
    poweredByHeader: false,
    agentRules: false,
    compress: false,
    skipTrailingSlashRedirect: true,
    cacheHandler: resolve('deploy/container/cache-handler.mjs'),
    allowedDevOrigins: DEV_LOOPBACK_ORIGINS,
    htmlLimitedBots: /.*/,
    outputFileTracingIncludes: {
        '/sites/*/og/**': ['./assets/og/**', './node_modules/pretendard/dist/web/static/woff/Pretendard-SemiBold.woff'],
        '/sites/keyboard-studio/api/kicad/render': ['./vendor/keyboard-studio/3dmodels/**'],
    },
    images: {
        remotePatterns: [...PUBLIC_FILE_HOSTS.map((host) => `https://${host}`), TRIP_R2_PUBLIC_BASE_URL, IMAGE_DEV_ORIGIN].flatMap(toImagePatterns),
        dangerouslyAllowLocalIP: Boolean(IMAGE_DEV_ORIGIN),
        deviceSizes: [640, 750, 828, 960, 1080, 1200, 1440, 1600, 1920, 2048, 2560, 3840],
        imageSizes: [32, 48, 64, 96, 128, 192, 256, 384],
        qualities: [75],
        formats: ['image/webp'],
        maximumDiskCacheSize: IMAGE_CACHE_MAX_BYTES,
    },
    experimental: {
        globalNotFound: true,
        imgOptMaxInputPixels: OPTIMIZED_IMAGE_MAX_PIXELS,
        imgOptOperationCache: false,
        turbopackFileSystemCacheForBuild: false,
        serverActions: { bodySizeLimit: '2mb' },
    },
}

const withNextIntl = createNextIntlPlugin('./src/app/i18n/request.ts')

export default withNextIntl(nextConfig)

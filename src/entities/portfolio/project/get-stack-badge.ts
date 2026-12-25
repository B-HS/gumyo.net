import { SITES } from '@shared/constants/site'

type StackStyle = { label?: string; background: string; foreground: string; icon?: string }

const STACK_STYLES: Readonly<Partial<Record<string, StackStyle>>> = {
    'Next.js 16': { background: '#000000', foreground: '#ffffff', icon: 'next' },
    'React 19': { background: '#AAEEFF', foreground: '#000000', icon: 'react' },
    'React 18': { background: '#AAEEFF', foreground: '#000000', icon: 'react' },
    'React Native': { background: '#61DAFB', foreground: '#000000', icon: 'react' },
    'Vue': { label: 'Vue 3', background: '#4FC08D', foreground: '#ffffff' },
    'Vite 4': { background: '#646CFF', foreground: '#ffffff' },
    'TypeScript': { background: '#007ACC', foreground: '#ffffff', icon: 'ts' },
    'Tailwind 4': { background: '#06B6D4', foreground: '#ffffff' },
    'Tailwind': { background: '#06B6D4', foreground: '#ffffff' },
    'shadcn/ui': { background: '#000000', foreground: '#ffffff' },
    'Drizzle ORM': { background: '#C5F74F', foreground: '#000000' },
    'Drizzle': { background: '#C5F74F', foreground: '#000000' },
    'MySQL': { background: '#4479A1', foreground: '#ffffff' },
    'SQLite': { background: '#003B57', foreground: '#ffffff' },
    'better-auth': { background: '#000000', foreground: '#ffffff' },
    'JWT': { background: '#000000', foreground: '#ffffff' },
    'Bun': { background: '#FBF0DF', foreground: '#000000' },
    'Hono': { background: '#E36002', foreground: '#ffffff', icon: 'https://hono.dev/favicon.ico' },
    'Vercel': { background: '#000000', foreground: '#ffffff' },
    'Cloudflare R2': { background: '#F38020', foreground: '#ffffff' },
    'Cloudflare': { background: '#F38020', foreground: '#ffffff' },
    'Docker': { background: '#2496ED', foreground: '#ffffff' },
    'Python 3.12': { background: '#3776AB', foreground: '#ffffff' },
    'Ollama': { background: '#000000', foreground: '#ffffff' },
    'Turborepo': { background: '#EF4444', foreground: '#ffffff' },
    'Expo SDK 54': { background: '#000020', foreground: '#ffffff' },
    'NativeWind': { background: '#06B6D4', foreground: '#ffffff' },
    'expo-maps': { background: '#4285F4', foreground: '#ffffff' },
    'ESP32': { background: '#E7352C', foreground: '#ffffff' },
    'C++': { background: '#00599C', foreground: '#ffffff' },
    'Rust': { background: '#000000', foreground: '#ffffff' },
    'wgpu': { background: '#40E0D0', foreground: '#000000' },
    'Lua': { background: '#000080', foreground: '#ffffff' },
    'PlatformIO': { background: '#F5822A', foreground: '#ffffff' },
    'Arduino': { background: '#00979D', foreground: '#ffffff' },
    'KMA API': { background: '#1E40AF', foreground: '#ffffff' },
    'Spring Boot': { background: '#6DB33F', foreground: '#ffffff' },
    'Java 17': { background: '#007396', foreground: '#ffffff' },
    'Satori': { background: '#1A1A1A', foreground: '#ffffff' },
    'WASM': { background: '#654FF0', foreground: '#ffffff' },
    'Chrome MV3': { background: '#4285F4', foreground: '#ffffff' },
    'tsdown': { background: '#DD3A0A', foreground: '#ffffff' },
    'CalDAV': { background: '#1E40AF', foreground: '#ffffff' },
    'React Compiler': { background: '#61DAFB', foreground: '#ffffff', icon: 'react' },
}

const FALLBACK_STYLE: StackStyle = { background: '#374151', foreground: '#ffffff' }

const BADGE_HEIGHT = 50
const BADGE_MIN_WIDTH = 250
const BADGE_CHARACTER_WIDTH = 20
const BADGE_ICON_SPACE = 50
const BADGE_PADDING = 30
const BADGE_ICON_SIZE = 28
const BADGE_FONT = { font: 'JetBrains Mono', fontSize: '32', fontWeight: '600' }
const BADGE_CLASS = 'rounded gap-2 antialiased tracking-tighter'

const getIconParams = (icon: string | undefined): Record<string, string> => {
    if (icon === undefined) return {}
    return URL.canParse(icon) ? { iconUrl: icon } : { icon }
}

/** Returns the image of one stack name, drawn by the badge site. A name without its own style gets a gray badge. */
export const getStackBadge = (name: string) => {
    const { label = name, background, foreground, icon } = STACK_STYLES[name] ?? FALLBACK_STYLE
    const textWidth = label.length * BADGE_CHARACTER_WIDTH + BADGE_PADDING
    const width = Math.max(BADGE_MIN_WIDTH, textWidth + (icon === undefined ? 0 : BADGE_ICON_SPACE))
    const params = new URLSearchParams({
        width: String(width),
        height: String(BADGE_HEIGHT),
        text: label,
        ...BADGE_FONT,
        color: foreground,
        backgroundColor: background,
        iconSize: String(BADGE_ICON_SIZE),
        tailwind: BADGE_CLASS,
        ...getIconParams(icon),
    })

    return { src: `${SITES.badge.origin}/api/image?${params}`, width, height: BADGE_HEIGHT }
}

import type { FC } from 'hono/jsx'
import { IconLibrary } from '@components/icon-library'
import { OutputBar } from '@components/output-bar'
import { PreviewStage } from '@components/preview-stage'
import { SettingsForm } from '@components/settings-form'

export const IconGenerator: FC = () => (
    <>
        <header class='sp-page-header' data-sticky-chrome='header'>
            <div class='flex items-center gap-3'>
                <h1 class='sp-page-title'>Icon Generator</h1>
                <span id='size-label' class='font-mono text-xs text-muted-foreground tabular-nums'>
                    800 × 250 px
                </span>
            </div>
            <div class='sp-bar-actions'>
                <button type='button' id='download-button' class='sp-btn border-s border-border' data-variant='ghost' data-size='bar'>
                    Download PNG
                </button>
                <button
                    type='button'
                    data-theme-toggle
                    class='sp-btn border-s border-border'
                    data-variant='ghost'
                    data-size='bar-icon'
                    aria-label='Toggle theme'>
                    <svg
                        width='16'
                        height='16'
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        stroke-width='1.75'
                        stroke-linecap='round'
                        stroke-linejoin='round'
                        aria-hidden='true'>
                        <circle cx='12' cy='12' r='9' />
                        <path d='M12 3a9 9 0 0 0 0 18Z' fill='currentColor' />
                    </svg>
                </button>
            </div>
        </header>
        <main class='flex flex-1 flex-col-reverse lg:flex-row'>
            <SettingsForm />
            <div class='flex min-w-0 flex-1 flex-col'>
                <PreviewStage />
                <IconLibrary />
                <OutputBar />
            </div>
        </main>
    </>
)

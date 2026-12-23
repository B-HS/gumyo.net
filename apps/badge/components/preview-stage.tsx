import type { FC } from 'hono/jsx'

export const PreviewStage: FC = () => (
    <div id='preview-container' class='grid min-h-60 flex-1 p-4 lg:min-h-96'>
        <div class='sp-reticle overflow-hidden p-6'>
            <div id='loading-spinner' class='sp-skeleton col-start-1 row-start-1 hidden h-32 w-64' role='status' aria-label='Loading preview'></div>
            <img
                id='preview-image'
                src='/api/image?width=800&height=250&text=Badge&font=Inter&fontSize=32&fontWeight=400&color=%23000000&backgroundColor=%23ffffff'
                alt='Preview'
                class='col-start-1 row-start-1 max-h-[60vh] max-w-full object-contain outline outline-border'
            />
            <div id='error-container' class='sp-alert col-start-1 row-start-1 hidden' data-variant='destructive' role='alert'>
                <p>Failed to load preview</p>
                <button type='button' id='retry-button' class='sp-btn self-start' data-variant='outline' data-size='sm'>
                    Retry
                </button>
            </div>
        </div>
    </div>
)

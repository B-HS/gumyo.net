import type { FC, PropsWithChildren } from 'hono/jsx'

export const Layout: FC<PropsWithChildren> = ({ children }) => (
    <html lang='en' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro'>
        <head>
            <meta charset='UTF-8' />
            <meta name='viewport' content='width=device-width, initial-scale=1.0' />
            <title>Icon Generator</title>
            <script src='/static/theme.js'></script>
            <link rel='stylesheet' href='/static/styles.built.css' />
            <script type='module' src='/static/client.js'></script>
        </head>
        <body>
            <div id='app' class='flex min-h-dvh flex-col'>
                {children}
            </div>
        </body>
    </html>
)

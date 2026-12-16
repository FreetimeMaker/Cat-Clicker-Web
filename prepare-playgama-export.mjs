import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

if (process.argv[2] === '--copy-sdk') {
    const require = createRequire(import.meta.url)
    copyFileSync(
        require.resolve('@playgama/bridge/dist/playgama-bridge.js'),
        'public/playgama-bridge.js'
    )
} else {
    const path = 'out/index.html'
    const html = readFileSync(path, 'utf8')
    const sdk = /<script\b[^>]*src="\/playgama-bridge\.js"[^>]*><\/script>/
    const tag = html.match(sdk)?.[0]
    if (!tag || /\b(?:async|defer)\b/.test(tag) || !html.includes('<head>')) {
        throw new Error('Expected a blocking Playgama SDK script in the export')
    }
    JSON.parse(readFileSync('out/playgama-bridge-config.json', 'utf8'))

    // Next.js hoists its async scripts ahead of the layout's script tag.
    const { version } = JSON.parse(
        readFileSync(new URL('./package.json', import.meta.url), 'utf8')
    )
    if (typeof version !== 'string' || !/^[0-9A-Za-z.+-]+$/.test(version)) {
        throw new Error('Expected a valid game version in package.json')
    }
    const initialize = `<script>window.playgamaStartup = Promise.resolve().then(() => { window.bridge.gameVersion = ${JSON.stringify(version)}; return window.bridge.initialize(); }); window.playgamaStartup.catch(() => {});</script>`
    writeFileSync(
        path,
        html.replace(sdk, '').replace('<head>', `<head>${tag}${initialize}`)
    )
}

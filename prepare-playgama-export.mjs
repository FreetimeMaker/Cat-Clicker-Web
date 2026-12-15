import { readFileSync, writeFileSync } from 'node:fs'

const path = 'out/index.html'
const html = readFileSync(path, 'utf8')
const sdk =
    /<script\b[^>]*src="https:\/\/bridge\.playgama\.com\/v2\/stable\/playgama-bridge\.js"[^>]*><\/script>/
const tag = html.match(sdk)?.[0]
if (!tag || /\b(?:async|defer)\b/.test(tag) || !html.includes('<head>')) {
    throw new Error('Expected a blocking Playgama SDK script in the export')
}
JSON.parse(readFileSync('out/playgama-bridge-config.json', 'utf8'))

// Next.js hoists its async scripts ahead of the layout's script tag.
const initialize =
    '<script>window.playgamaStartup = Promise.resolve().then(() => window.bridge.initialize()); window.playgamaStartup.catch(() => {});</script>'
writeFileSync(
    path,
    html.replace(sdk, '').replace('<head>', `<head>${tag}${initialize}`)
)

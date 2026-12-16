import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, posix } from 'node:path'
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
    const sdk = /<script\b[^>]*src="\.\/playgama-bridge\.js"[^>]*><\/script>/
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
    const initialize = `<script>
window.playgamaStartup = Promise.resolve().then(() => {
    if (!window.bridge) throw new Error('Playgama Bridge did not load');
    window.bridge.gameVersion = ${JSON.stringify(version)};
    return window.bridge.initialize();
});
Promise.all([window.playgamaStartup, new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))]).then(() => {
    for (const template of document.querySelectorAll('template[data-game-start]')) {
        const element = template.content.firstElementChild;
        if (element.tagName === 'SCRIPT') {
            const script = document.createElement('script');
            for (const attribute of element.attributes) script.setAttribute(attribute.name, attribute.value);
            script.textContent = element.textContent;
            template.replaceWith(script);
        } else {
            template.replaceWith(element);
        }
    }
}).catch(error => {
    console.error('Playgama startup failed', error);
    document.body.textContent = 'Cat Clicker could not start. Please reload to try again.';
});
</script>`
    // Keep game resources inert until the Bridge has initialized.
    const deferred = html
        .replace(sdk, '')
        .replace(
            /<script\b[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/g,
            (element) => `<template data-game-start>${element}</template>`
        )
        .replaceAll('"/favicons/', '"./favicons/')
    writeFileSync(path, deferred.replace('<head>', `<head>${tag}${initialize}`))

    for (const file of readdirSync('out/_next', { recursive: true })) {
        if (!file.endsWith('.css')) continue
        const cssPath = `out/_next/${file.replaceAll('\\', '/')}`
        const assets = posix.relative(
            dirname(cssPath).replaceAll('\\', '/'),
            'out/assets'
        )
        const css = readFileSync(cssPath, 'utf8')
        writeFileSync(
            cssPath,
            css.replace(/(url\(["']?)\/assets\//g, `$1${assets}/`)
        )
    }
}

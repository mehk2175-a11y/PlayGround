import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const runtime = join(process.env.HOME || '', '.local/share/omgithub-playwright')
if (process.platform === 'linux' && !process.env.DISPLAY) {
  process.env.DISPLAY = `:${readFileSync(join(runtime, 'display'), 'utf8').trim()}`
}
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
const browserConfig = JSON.parse(readFileSync(configPath, 'utf8')).browser.launchOptions
const target = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const readySelector = process.env.CAPTURE_READY_SELECTOR || '#gameWrap'

if (!target || !output) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
let parsedTarget
try {
  parsedTarget = new URL(target)
  if (!['http:', 'https:'].includes(parsedTarget.protocol)) throw new Error('URL must use HTTP or HTTPS.')
} catch (error) {
  throw new Error(`Invalid CAPTURE_URL: ${error.message}`)
}

mkdirSync(resolve(output), { recursive: true })
let browser
let exitCode = 1
try {
  try {
    browser = await chromium.launch({ ...browserConfig, timeout: 30000 })
  } catch (error) {
    error.exitCode = 75
    throw error
  }

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.setDefaultTimeout(20000)
    const defects = []
    page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`))
    page.on('response', response => {
      if (new URL(response.url()).origin === parsedTarget.origin && response.status() >= 400) {
        defects.push(`HTTP ${response.status()}: ${response.url()}`)
      }
    })

    let response
    try {
      response = await page.goto(target, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      error.exitCode = 75
      throw error
    }
    if (!response) {
      const error = new Error(`No HTTP response while opening ${target}`)
      error.exitCode = 75
      throw error
    }
    if (!response.ok()) {
      const error = new Error(`HTTP ${response.status()} opening ${target}`)
      error.exitCode = [408, 429, 500, 502, 503, 504].includes(response.status()) ? 75 : 1
      throw error
    }

    await page.locator(readySelector).waitFor({ state: 'visible', timeout: 20000 })
    const rendered = await page.locator(readySelector).evaluate(element => {
      const box = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
    })
    if (!rendered) throw new Error(`Rendered content is not visible: ${readySelector}`)
    await page.evaluate(() => document.fonts?.ready)
    await page.waitForTimeout(600)

    if (defects.length) throw new Error(`Page rendering failed: ${defects.join('; ')}`)
    const destination = join(resolve(output), `final-${name}.png`)
    try {
      await page.screenshot({ path: destination, fullPage: false, timeout: 30000 })
    } catch (error) {
      if (error.name === 'TimeoutError' || !browser.isConnected()) error.exitCode = 75
      throw error
    }
    console.log(`Captured ${name} (${width}x${height}) from ${target} -> ${destination}`)
    await page.close()
  }
  exitCode = 0
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try {
      await browser.close()
    } catch (error) {
      console.error(`Could not close capture browser cleanly: ${error.message}`)
      if (exitCode === 0) exitCode = 75
    }
  }
}
process.exitCode = exitCode

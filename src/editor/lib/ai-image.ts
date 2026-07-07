// Pollinations.ai image generation adapter.
//
// Key insight: pollinations.ai blocks programmatic `fetch()` to the image
// endpoint with a Cloudflare Turnstile challenge (HTTP 403 "Missing Turnstile
// token"), but it ALLOWS direct image requests (like <img> tags or curl),
// which send `Sec-Fetch-Dest: image` and no `Origin`. The response includes
// `Access-Control-Allow-Origin`, so an <img crossorigin="anonymous"> can be
// drawn to a canvas and read back as a dataURL without tainting.
//
// So the default path is anonymous (no API key): load via <img>, draw to
// canvas, toDataURL(). An optional API key path (OpenAI-compatible POST) is
// kept for premium models or higher rate limits.

import type { Settings } from '@/editor/stores/settings'

export interface GenerateOptions {
  prompt: string
  size?: string
  seed?: number
}

export interface GenerateResult {
  dataUrl: string
}

export class AiImageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AiImageError'
  }
}

function parseSize(size: string): { width: number; height: number } {
  const m = /^(\d+)x(\d+)$/.exec(size.trim())
  if (!m) return { width: 1024, height: 1024 }
  return { width: parseInt(m[1], 10), height: parseInt(m[2], 10) }
}

function loadImage(url: string, timeoutMs: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image()
    im.crossOrigin = 'anonymous'
    let done = false
    const timer = setTimeout(() => {
      if (done) return
      done = true
      reject(new AiImageError(`Pollinations 生成超时（${Math.round(timeoutMs / 1000)}s），请重试`))
    }, timeoutMs)
    im.onload = () => {
      if (done) return
      done = true
      clearTimeout(timer)
      resolve(im)
    }
    im.onerror = () => {
      if (done) return
      done = true
      clearTimeout(timer)
      reject(new AiImageError('Pollinations 图片加载失败，可能是该模型需要 API Key 或被限流，请重试或换模型'))
    }
    im.src = url
  })
}

function imageToDataUrl(im: HTMLImageElement, mime: string): string {
  const c = document.createElement('canvas')
  c.width = im.naturalWidth
  c.height = im.naturalHeight
  const ctx = c.getContext('2d')
  if (!ctx) throw new AiImageError('无法创建 canvas 上下文')
  ctx.drawImage(im, 0, 0)
  try {
    return c.toDataURL(mime)
  } catch {
    throw new AiImageError('图片跨域无法读取像素。若持续出现，请在「设置」里填入 API Key。')
  }
}

async function generateAnon(
  settings: Settings,
  prompt: string,
  width: number,
  height: number,
  seed: number,
): Promise<GenerateResult> {
  const params = new URLSearchParams({
    model: settings.pollModel || 'flux',
    width: String(width),
    height: String(height),
    seed: String(seed),
    nologo: settings.pollNologo ? 'true' : 'false',
    enhance: settings.pollEnhance ? 'true' : 'false',
  })
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`
  // A declarativeNetRequest rule strips the Origin/Sec-Fetch-* headers from
  // this request and injects Access-Control-Allow-Origin on the response, so
  // the browser fetch looks like an anonymous direct download (like curl) and
  // bypasses pollinations' Cloudflare Turnstile check, while still being
  // readable as a blob. If DNR is unavailable (e.g. running outside the
  // extension), fall back to <img>+canvas.
  try {
    const res = await fetch(url)
    if (!res.ok) throw new AiImageError(`Pollinations HTTP ${res.status}`)
    const blob = await res.blob()
    if (!blob.type.startsWith('image/')) {
      throw new AiImageError('Pollinations 未返回图片（可能被限流，请重试或换模型）')
    }
    return { dataUrl: await blobToDataUrl(blob) }
  } catch (e) {
    if (e instanceof AiImageError) throw e
    // Fall back to <img>+canvas (works for display but may taint canvas
    // without DNR-injected CORS; surface a clear error if so).
    const im = await loadImage(url, 90_000)
    return { dataUrl: imageToDataUrl(im, 'image/png') }
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new AiImageError('读取图片失败'))
    r.readAsDataURL(blob)
  })
}

async function generateWithKey(
  settings: Settings,
  prompt: string,
  width: number,
  height: number,
  seed: number,
): Promise<GenerateResult> {
  const url = 'https://gen.pollinations.ai/v1/images/generations'
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.pollApiKey}`,
    },
    body: JSON.stringify({
      model: settings.pollModel || 'flux',
      prompt,
      n: 1,
      size: `${width}x${height}`,
      seed,
      response_format: 'b64_json',
    }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    if (res.status === 401 || res.status === 403) {
      throw new AiImageError(`Pollinations 鉴权失败（${res.status}）：${text.slice(0, 120)}。请检查 API Key。`)
    }
    throw new AiImageError(`Pollinations 错误：HTTP ${res.status} ${text}`.slice(0, 200))
  }
  const data = await res.json()
  const b64 = data?.data?.[0]?.b64_json
  if (b64) return { dataUrl: `data:image/png;base64,${b64}` }
  const imgUrl = data?.data?.[0]?.url
  if (imgUrl) {
    const im = await loadImage(imgUrl, 90_000)
    return { dataUrl: imageToDataUrl(im, 'image/png') }
  }
  throw new AiImageError('Pollinations 未返回图片')
}

export async function generateImage(
  settings: Settings,
  opts: GenerateOptions,
): Promise<GenerateResult> {
  const prompt = opts.prompt.trim()
  if (!prompt) throw new AiImageError('提示词为空')

  const { width, height } = parseSize(opts.size || settings.imageSize)
  const seed = opts.seed ?? Math.floor(Math.random() * 1_000_000)

  if (settings.pollApiKey && settings.pollApiKey.trim()) {
    return await generateWithKey(settings, prompt, width, height, seed)
  }
  return await generateAnon(settings, prompt, width, height, seed)
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CanvasConfig, ComponentNode } from '@/editor/componentNodeTypes'

const PROD_BACKEND = 'https://makeui-backend.vercel.app'

const canvasConfig: CanvasConfig = {
  layoutMode: 'flex',
  style: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    flexWrap: 'nowrap',
    backgroundColor: '#fff',
  },
}

const tree: ComponentNode[] = [{ id: 'a', type: 'View', x: 0, y: 0, style: {}, children: [] }]

// Env vars are read at module load time, so each test re-imports a fresh copy.
async function loadService() {
  vi.resetModules()
  return import('@/services/aiLayoutService')
}

const jsonResponse = (body: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => body }) as unknown as Response

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('generateLayoutSuggestions', () => {
  it('posts to the production backend by default', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ suggestions: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const { generateLayoutSuggestions } = await loadService()
    await generateLayoutSuggestions(tree, canvasConfig)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`${PROD_BACKEND}/api/ai/layout`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ componentTree: tree, canvasConfig })
  })

  it('uses the env backend url when one is provided', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', 'http://10.0.2.2:3000')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ suggestions: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const { generateLayoutSuggestions } = await loadService()
    await generateLayoutSuggestions(tree, canvasConfig)

    expect(fetchMock.mock.calls[0][0]).toBe('http://10.0.2.2:3000/api/ai/layout')
  })

  it('sends a bearer token when configured', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', 'secret-token')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ suggestions: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const { generateLayoutSuggestions } = await loadService()
    await generateLayoutSuggestions(tree, canvasConfig)

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer secret-token')
  })

  it('omits the authorization header when no token is configured', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ suggestions: [] }))
    vi.stubGlobal('fetch', fetchMock)

    const { generateLayoutSuggestions } = await loadService()
    await generateLayoutSuggestions(tree, canvasConfig)

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('returns the parsed payload', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    const payload = { suggestions: [{ componentTree: tree, improvements: ['nicer'], label: 'Modern' }] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(payload)))

    const { generateLayoutSuggestions } = await loadService()
    await expect(generateLayoutSuggestions(tree, canvasConfig)).resolves.toEqual(payload)
  })

  it('surfaces the backend error message', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'AI quota exceeded' }, false, 429)))

    const { generateLayoutSuggestions } = await loadService()
    await expect(generateLayoutSuggestions(tree, canvasConfig)).rejects.toThrow('AI quota exceeded')
  })

  it('falls back to the HTTP status when the body is not JSON', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    const rejected = { ok: false, status: 500, json: async () => { throw new Error('not json') } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(rejected as unknown as Response))

    const { generateLayoutSuggestions } = await loadService()
    await expect(generateLayoutSuggestions(tree, canvasConfig)).rejects.toThrow('HTTP 500')
  })

  it('maps aborts to a timeout message', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    const abortError = Object.assign(new Error('aborted'), { name: 'AbortError' })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError))

    const { generateLayoutSuggestions } = await loadService()
    await expect(generateLayoutSuggestions(tree, canvasConfig)).rejects.toThrow('AI request timed out')
  })

  it('maps network failures to a readable message', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network request failed')))

    const { generateLayoutSuggestions } = await loadService()
    await expect(generateLayoutSuggestions(tree, canvasConfig)).rejects.toThrow('Cannot reach AI backend')
  })

  it('rethrows unexpected errors untouched', async () => {
    vi.stubEnv('EXPO_PUBLIC_AI_BACKEND_URL', '')
    vi.stubEnv('EXPO_PUBLIC_AI_AUTH_TOKEN', '')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')))

    const { generateLayoutSuggestions } = await loadService()
    await expect(generateLayoutSuggestions(tree, canvasConfig)).rejects.toThrow('boom')
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAiSuggestionStore } from '@/editor/aiSuggestionStore'
import { useComponentNodeStore } from '@/editor/componentNodeStore'
import { createComponentFile } from '@/data/componentFileRepository'
import { generateLayoutSuggestions } from '@/services/aiLayoutService'

vi.mock('@/data/componentFileRepository', () => ({ createComponentFile: vi.fn() }))
vi.mock('@/services/aiLayoutService', () => ({ generateLayoutSuggestions: vi.fn() }))

const response = {
  suggestions: [{
    label: 'More space',
    improvements: ['Increased spacing'],
    componentTree: [{ id: 'root', type: 'View' as const, x: 0, y: 0, style: { gap: 16 } }],
  }],
}

beforeEach(() => {
  vi.resetAllMocks()
  useAiSuggestionStore.getState().discardSuggestions()
  useComponentNodeStore.getState().startNewFile(5)
  useComponentNodeStore.getState().replaceTree([{ id: 'root', type: 'View', x: 0, y: 0, style: { gap: 4 } }])
})

describe('layout comparison', () => {
  it('stays closed after a discarded regeneration finishes', async () => {
    vi.mocked(generateLayoutSuggestions).mockResolvedValueOnce(response)
    await useAiSuggestionStore.getState().fetchSuggestions()

    let finish!: (value: typeof response) => void
    vi.mocked(generateLayoutSuggestions).mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
    const regeneration = useAiSuggestionStore.getState().fetchSuggestions()

    useAiSuggestionStore.getState().discardSuggestions()
    finish(response)
    await regeneration

    expect(useAiSuggestionStore.getState()).toMatchObject({
      showAiPreview: false, aiSuggestions: null, aiLoading: false,
    })
  })

  it('keeps the preview and original available if saving the copy fails', async () => {
    const original = useComponentNodeStore.getState().componentTree
    vi.mocked(generateLayoutSuggestions).mockResolvedValueOnce(response)
    await useAiSuggestionStore.getState().fetchSuggestions()
    useAiSuggestionStore.getState().selectSuggestion(1)
    vi.mocked(createComponentFile).mockRejectedValueOnce(new Error('Write failed'))

    await expect(useAiSuggestionStore.getState().applyWithBackup('Original.tsx')).rejects.toThrow('Write failed')
    expect(useComponentNodeStore.getState().componentTree).toBe(original)
    expect(useAiSuggestionStore.getState()).toMatchObject({ showAiPreview: true, selectedIndex: 1 })

    vi.mocked(createComponentFile).mockResolvedValueOnce(9)
    await useAiSuggestionStore.getState().applyWithBackup('Original.tsx')
    expect(vi.mocked(createComponentFile).mock.lastCall?.[2]).toBe(original)
    expect(vi.mocked(createComponentFile).mock.lastCall?.[4]).toBe(5)
    expect(useComponentNodeStore.getState().componentTree).toBe(response.suggestions[0].componentTree)
    expect(useAiSuggestionStore.getState()).toMatchObject({ showAiPreview: false, undoAvailable: true })
  })

  it('keeps the chosen option when the original is shown for comparison', async () => {
    vi.mocked(generateLayoutSuggestions).mockResolvedValueOnce(response)
    await useAiSuggestionStore.getState().fetchSuggestions()
    useAiSuggestionStore.getState().selectSuggestion(1)

    useAiSuggestionStore.getState().selectSuggestion(0)
    expect(useAiSuggestionStore.getState()).toMatchObject({ selectedIndex: 0, chosenIndex: 1 })

    vi.mocked(createComponentFile).mockResolvedValueOnce(9)
    await useAiSuggestionStore.getState().applyWithBackup('Original.tsx')
    expect(useComponentNodeStore.getState().componentTree).toBe(response.suggestions[0].componentTree)
  })
})

import { describe, expect, it } from 'vitest'
import { LANGUAGES, MESSAGES, translate, type MessageKey } from './i18n'

const keys = Object.keys(MESSAGES.pt) as MessageKey[]
const vars = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('textos traduzidos', () => {
  it.each(LANGUAGES.map((l) => l.code))('%s tem todas as chaves, sem texto vazio', (lang) => {
    expect(Object.keys(MESSAGES[lang]).sort()).toEqual([...keys].sort())
    const empty = keys.filter((k) => !MESSAGES[lang][k].trim())
    expect(empty).toEqual([])
  })

  it('usa as mesmas variáveis ({sites}, {count}...) em todos os idiomas', () => {
    const mismatched = keys.filter((k) => {
      const expected = vars(MESSAGES.pt[k]).join()
      return vars(MESSAGES.en[k]).join() !== expected || vars(MESSAGES.de[k]).join() !== expected
    })
    expect(mismatched).toEqual([])
  })

  it('preenche as variáveis', () => {
    const key = keys.find((k) => vars(MESSAGES.en[k]).length > 0)!
    const filled = translate('en', key, Object.fromEntries(vars(MESSAGES.en[key]).map((v) => [v, 'X'])))
    expect(filled).not.toMatch(/\{\w+\}/)
  })
})

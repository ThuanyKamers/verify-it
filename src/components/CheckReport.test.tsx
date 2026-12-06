import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { DEMO_URLS, seedState } from '../lib/seed'
import { check, type CheckResult } from '../lib/verify'
import { CheckReport } from './CheckReport'

// Sem localStorage (ambiente Node), o I18nProvider usa o idioma padrão: inglês.
const t = (key: MessageKey, vars?: Record<string, string | number>) => translate('en', key, vars)

function render(result: CheckResult, opts: { plate?: string; reported?: boolean } = {}) {
  const html = renderToStaticMarkup(
    <I18nProvider>
      <CheckReport result={result} plate={opts.plate ?? ''} reported={opts.reported ?? false} onReport={() => {}} onFocusPlate={() => {}} />
    </I18nProvider>,
  )
  // Texto visível, sem tags e com as entidades HTML decodificadas.
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
  return { html, text }
}

const state = seedState()

describe('tela de resultado: verificado', () => {
  const result = check(state, { url: DEMO_URLS.verified })

  it('mostra o carimbo, os dados do veículo e o código da verificação', () => {
    expect(result.status).toBe('verified')
    const { html, text } = render(result)
    expect(html).toContain('report-verified')
    expect(html).toContain('role="status"')
    expect(text).toContain(t('status.verified'))
    expect(text).toContain(t('result.verified.body'))
    expect(text).toContain(result.listing!.checkId)
    expect(text).toContain(`${result.listing!.make} ${result.listing!.model} ${result.listing!.year}`)
  })

  it('lista o próprio anúncio entre os links oficiais', () => {
    const { text } = render(result)
    expect(text).toContain(t('result.related'))
    expect(text).toContain(t('result.thisListing'))
  })

  it('não mostra motivos de risco nem o botão de denúncia', () => {
    const { html, text } = render(result)
    expect(html).not.toContain('class="reasons"')
    expect(text).not.toContain(t('result.report'))
  })
})

describe('tela de resultado: possível golpe', () => {
  const result = check(state, { url: DEMO_URLS.cloned, plate: DEMO_URLS.clonedPlate, plateCountry: 'DE' })

  it('mostra o carimbo, os motivos e o que fazer', () => {
    expect(result.status).toBe('scam')
    const { html, text } = render(result)
    expect(html).toContain('report-scam')
    expect(text).toContain(t('status.scam'))
    for (const r of result.reasons) expect(text).toContain(t(`reason.${r}` as MessageKey, { n: result.reportCount }))
    expect(text).toContain(t('result.scam.steps'))
    expect(text).toContain(t('result.scam.step1'))
  })

  it('aponta os links oficiais do veículo, sem marcar nenhum como "este anúncio"', () => {
    const { text } = render(result)
    expect(result.related.length).toBeGreaterThan(0)
    expect(text).toContain(t('result.related'))
    expect(text).toContain(t('result.scam.step3'))
    expect(text).not.toContain(`(${t('result.thisListing')})`)
  })

  it('troca o botão de denúncia pela confirmação depois de denunciar', () => {
    expect(render(result).text).toContain(t('result.report'))
    const after = render(result, { reported: true }).text
    expect(after).toContain(t('result.reported'))
    expect(after).not.toContain(t('result.report'))
  })
})

describe('tela de resultado: não verificado', () => {
  const url = 'https://www.mobile.de/auto-inserat/opel-corsa-1-2-benzin/12345678.html'
  const result = check(state, { url })

  it('mostra o carimbo, o motivo e como confirmar', () => {
    expect(result.status).toBe('unverified')
    const { html, text } = render(result)
    expect(html).toContain('report-unverified')
    expect(text).toContain(t('status.unverified'))
    expect(text).toContain(t('reason.notFound'))
    expect(text).toContain(t('result.unverified.how'))
    expect(text).not.toContain(t('result.related'))
  })

  it('sem placa, sugere refazer a consulta com a placa', () => {
    const { text } = render(result)
    expect(text).toContain(t('result.unverified.how2'))
    expect(text).toContain(t('result.unverified.withPlate'))
  })

  it('com placa, não pede a placa de novo', () => {
    const { text } = render(result, { plate: 'B AB 1234' })
    expect(text).not.toContain(t('result.unverified.how2'))
    expect(text).not.toContain(t('result.unverified.withPlate'))
  })

  it('oferece a denúncia discreta e depois a confirmação', () => {
    expect(render(result).text).toContain(t('result.unverified.suspicious'))
    expect(render(result, { reported: true }).text).toContain(t('result.reported'))
  })
})

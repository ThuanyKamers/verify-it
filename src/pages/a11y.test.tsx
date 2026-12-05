import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate } from '../i18n'
import { seedState } from '../lib/seed'
import { MarketPage } from './MarketPage'
import { VehiclePage } from './VehiclePage'

const state = seedState()
const render = (node: React.ReactNode) => renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>)

describe('acessibilidade dos filtros do marketplace', () => {
  const html = render(<MarketPage state={state} />)

  it('dá um nome à área de busca para o leitor de tela', () => {
    expect(html).toContain(`role="search" aria-label="${translate('en', 'mk.filters')}"`)
  })

  it('explica por que o raio está desativado enquanto não há localização', () => {
    expect(html).toMatch(/<select[^>]*disabled=""[^>]*aria-describedby="market-radius-hint"/)
    expect(html).toContain(`id="market-radius-hint" class="visually-hidden">${translate('en', 'mk.radiusHint')}`)
  })

  it('anuncia a contagem de resultados quando os filtros mudam', () => {
    expect(html).toContain('role="status" aria-live="polite" aria-atomic="true"')
  })
})

describe('acessibilidade do pop-up de mensagem', () => {
  const listing = state.listings.find((l) => l.status === 'active')!
  const html = render(<VehiclePage state={state} checkId={listing.checkId} />)

  it('avisa que o botão de contato abre um pop-up', () => {
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"/)
  })

  it('liga o pop-up ao título e à descrição, com a dica do Esc', () => {
    expect(html).toMatch(/<dialog[^>]*aria-labelledby="vehicle-dialog-title"[^>]*aria-describedby="vehicle-dialog-desc"/)
    expect(html).toContain('id="vehicle-dialog-title"')
    expect(html).toContain(translate('en', 'vp.dialogHint'))
  })

  it('esconde do leitor de tela a seta decorativa do link de voltar', () => {
    expect(html).toContain('<span aria-hidden="true">← </span>')
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { mockDetails } from '../lib/mockListing'
import { seedState } from '../lib/seed'
import { maskPlate } from '../lib/validation'
import type { AppState, Listing } from '../lib/verify'
import { listedWhen, MarketplacePage } from './MarketplacePage'

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey, vars?: Record<string, string | number>) => esc(translate('en', key, vars))

const base = seedState()
const first = base.listings[0]

/** Renderiza a cópia do anúncio, trocando campos do primeiro anúncio do seed quando preciso. */
function render(patch: Partial<Listing> = {}, checkId = first.checkId) {
  const state: AppState = { ...base, listings: [{ ...first, ...patch }, ...base.listings.slice(1)] }
  return renderToStaticMarkup(
    <I18nProvider>
      <MarketplacePage state={state} checkId={checkId} />
    </I18nProvider>,
  )
}

describe('listedWhen', () => {
  const now = '2026-01-10T12:00:00.000Z'
  const ago = (minutes: number) => new Date(new Date(now).getTime() - minutes * 60000).toISOString()

  it('fica vazio para anúncios de menos de dois minutos', () => {
    expect(listedWhen(now, 'en', now)).toBe('')
    expect(listedWhen(ago(1), 'en', now)).toBe('')
  })

  it('usa minutos, horas e dias conforme a idade do anúncio', () => {
    expect(listedWhen(ago(5), 'en', now)).toBe('5 minutes ago')
    expect(listedWhen(ago(180), 'en', now)).toBe('3 hours ago')
    expect(listedWhen(ago(1440), 'en', now)).toBe('yesterday')
    expect(listedWhen(ago(1440 * 4), 'en', now)).toBe('4 days ago')
  })

  it('segue o idioma pedido', () => {
    expect(listedWhen(ago(180), 'pt-BR', now)).toBe('há 3 horas')
    expect(listedWhen(ago(180), 'de', now)).toBe('vor 3 Stunden')
  })
})

describe('MarketplacePage', () => {
  it('avisa quando o anúncio não existe e oferece voltar', () => {
    const out = render({}, 'nao-existe')
    expect(out).toContain(`<p>${en('mp.notFound')}</p>`)
    expect(out).toContain(en('mp.back'))
    expect(out).not.toContain('fb-panel')
  })

  it('mostra título, preço em euro e a placa mascarada', () => {
    const out = render()
    const d = mockDetails(first)
    expect(out).toContain(`<h1>${esc(`${first.year} ${first.make} ${first.model}`)}</h1>`)
    const price = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(d.price)
    expect(out).toContain(`<p class="fb-price">${esc(price)}</p>`)
    expect(out).toContain(en('mp.plateLine', { plate: maskPlate(first.plate) }))
    expect(out).not.toContain(esc(first.plate) + '<')
  })

  it('usa singular ou plural para o número de proprietários', () => {
    expect(render({ ad: { owners: 1 } })).toContain(en('mp.owner1'))
    expect(render({ ad: { owners: 3 } })).toContain(en('mp.ownersN', { n: 3 }))
  })

  it('começa com a descrição recolhida e o botão "ver mais"', () => {
    const out = render()
    expect(out).toContain('fb-desc fb-clamp')
    expect(out).toContain(en('mp.seeMore'))
  })

  it('sem foto real mostra setas e quatro miniaturas, com só a primeira marcada', () => {
    const out = render({ make: 'Fiat', model: 'Uno' })
    expect(out).toContain(`aria-label="${en('mp.prev')}"`)
    expect(out).toContain(`aria-label="${en('mp.next')}"`)
    for (let n = 1; n <= 4; n++) expect(out).toContain(`aria-label="${en('mp.photo', { n, total: 4 })}"`)
    expect(out.match(/aria-current="true"/g)).toHaveLength(1)
  })

  it('com foto real mostra o crédito em vez das setas e miniaturas', () => {
    const out = render({ make: 'Honda', model: 'Civic EXL' })
    expect(out).toContain('fb-credit')
    expect(out).not.toContain('fb-thumbs')
    expect(out).not.toContain('fb-prev')
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { MARKET_SITE } from '../lib/market'
import { photoFor } from '../lib/photos'
import { seedState } from '../lib/seed'
import type { AppState, Listing } from '../lib/verify'
import { MarketPage } from './MarketPage'

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey, vars?: Record<string, string | number>) => esc(translate('en', key, vars))

const base = seedState()
const first = base.listings.find((l) => l.status === 'active')!

function render(listings: Listing[]) {
  const state: AppState = { ...base, listings }
  return renderToStaticMarkup(
    <I18nProvider>
      <MarketPage state={state} />
    </I18nProvider>,
  )
}

/** Um anúncio derivado do primeiro ativo do seed, com outra placa e outro checkId. */
function listing(patch: Partial<Listing>): Listing {
  return { ...first, ...patch }
}

const cards = (out: string) => out.match(/<li class="car-card">/g)?.length ?? 0

describe('MarketPage', () => {
  it('mostra o estado vazio quando não há anúncio publicado', () => {
    const out = render([listing({ status: 'draft' }), listing({ plate: 'XYZ9A99', checkId: 'sold', status: 'sold' })])
    expect(out).toContain(`<p class="market-empty">${en('mk.empty')}</p>`)
    expect(out).toContain(en('mk.results', { n: 0 }))
    expect(out).not.toContain('market-grid')
    expect(out).not.toContain(en('mk.reset'))
  })

  it('lista só os anúncios ativos e usa o singular para um resultado', () => {
    const out = render([listing({ status: 'active' }), listing({ plate: 'XYZ9A99', checkId: 'draft', status: 'draft' })])
    expect(cards(out)).toBe(1)
    expect(out).toContain(en('mk.results.one'))
    expect(out).not.toContain('#/market/draft')
  })

  it('agrupa por placa e abre o anúncio do próprio marketplace quando existe', () => {
    const out = render([
      listing({ checkId: 'old', site: 'www.olx.com.br', createdAt: '2020-01-01T00:00:00.000Z' }),
      listing({ checkId: 'own', site: MARKET_SITE, createdAt: '2024-01-01T00:00:00.000Z' }),
    ])
    expect(cards(out)).toBe(1)
    expect(out).toContain('href="#/market/own"')
    expect(out).not.toContain('#/market/old')
  })

  it('sem anúncio no marketplace, abre o mais antigo do grupo', () => {
    const out = render([
      listing({ checkId: 'newer', site: 'www.olx.com.br', createdAt: '2024-01-01T00:00:00.000Z' }),
      listing({ checkId: 'older', site: 'www.webmotors.com.br', createdAt: '2020-01-01T00:00:00.000Z' }),
    ])
    expect(out).toContain('href="#/market/older"')
    expect(out).not.toContain('#/market/newer')
  })

  it('ordena do mais novo para o mais antigo por padrão', () => {
    const out = render([
      listing({ checkId: 'a-old', plate: 'AAA1A11', createdAt: '2020-01-01T00:00:00.000Z' }),
      listing({ checkId: 'b-new', plate: 'BBB2B22', createdAt: '2024-01-01T00:00:00.000Z' }),
    ])
    expect(out.indexOf('#/market/b-new')).toBeLessThan(out.indexOf('#/market/a-old'))
    expect(out).toContain(en('mk.results', { n: 2 }))
  })

  it('credita cada foto uma vez só, com links que abrem em nova aba', () => {
    const photo = photoFor(first)!
    const out = render([listing({ plate: 'AAA1A11', checkId: 'x' }), listing({ plate: 'BBB2B22', checkId: 'y' })])
    expect(photo).toBeDefined()
    expect(out).toContain(`<h2>${en('mk.credits')}</h2>`)
    expect(out.split(`href="${photo.sourceUrl}"`).length - 1).toBe(1)
    expect(out).toContain('rel="noopener noreferrer license"')
  })

  it('deixa o raio desativado enquanto não há local escolhido', () => {
    const out = render([listing({})])
    expect(out).toMatch(/<select disabled="" aria-describedby="market-radius-hint">/)
    expect(out).toContain(en('mk.radiusHint'))
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { photoFor } from '../lib/photos'
import { seedState } from '../lib/seed'
import { maskPlate } from '../lib/validation'
import type { AppState, Listing } from '../lib/verify'
import { VehiclePage } from './VehiclePage'

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey, vars?: Record<string, string | number>) => esc(translate('en', key, vars))

const base = seedState()
const first = base.listings[0]

/** Renderiza a página de um anúncio, trocando campos do primeiro anúncio do seed quando preciso. */
function render(patch: Partial<Listing> = {}, checkId = first.checkId) {
  const state: AppState = { ...base, listings: [{ ...first, ...patch }, ...base.listings.slice(1)] }
  return renderToStaticMarkup(
    <I18nProvider>
      <VehiclePage state={state} checkId={checkId} />
    </I18nProvider>,
  )
}

describe('VehiclePage', () => {
  it('avisa quando o anúncio não existe e oferece voltar ao marketplace', () => {
    const out = render({}, 'nao-existe')
    expect(out).toContain('href="#/market"')
    expect(out).toContain(en('vp.back'))
    expect(out).toContain(`<p class="market-empty">${en('vp.missing')}</p>`)
    expect(out).not.toContain('<dialog')
  })

  it('mostra título, ano e a placa mascarada nos detalhes', () => {
    const out = render()
    expect(out).toContain(`<h1>${esc(`${first.make} ${first.model}`)}</h1>`)
    expect(out).toContain(`<dd>${first.year}</dd>`)
    expect(out).toContain(`<dd>${esc(maskPlate(first.plate))}</dd>`)
    expect(out).not.toContain(`<dd>${esc(first.plate)}</dd>`)
  })

  it('sem foto real mostra as quatro vistas como miniaturas, com só a primeira marcada', () => {
    const out = render({ make: 'Fiat', model: 'Uno' })
    expect(photoFor({ make: 'Fiat', model: 'Uno' })).toBeUndefined()
    for (let n = 1; n <= 4; n++) expect(out).toContain(`aria-label="${en('mp.photo', { n, total: 4 })}"`)
    expect(out.match(/aria-current="true"/g)).toHaveLength(1)
    expect(out).toContain(`<p class="vehicle-kind">${en('mk.type.car')}</p>`)
  })

  it('com foto real mostra o crédito em vez das miniaturas', () => {
    const out = render({ make: 'Honda', model: 'Civic EXL' })
    expect(out).toContain('<img')
    expect(out).toContain('vehicle-credit')
    expect(out).not.toContain('vehicle-thumbs')
  })

  it('identifica motos pelo tipo do veículo', () => {
    const out = render({ make: 'Yamaha', model: 'MT-07' })
    expect(out).toContain(`<p class="vehicle-kind">${en('mk.type.motorcycle')}</p>`)
  })

  it('anúncio ativo permite contatar o vendedor por um diálogo acessível', () => {
    const out = render({ status: 'active' })
    const button = out.match(/<button[^>]*aria-haspopup="dialog"[^>]*>[^<]*<\/button>/)?.[0] ?? ''
    expect(button).toContain(en('vp.contact'))
    expect(button).not.toContain('disabled')
    expect(out).not.toContain('vehicle-sold')
    expect(out).toContain('aria-labelledby="vehicle-dialog-title"')
    expect(out).toContain('aria-describedby="vehicle-dialog-desc"')
    expect(out).toContain('<form method="dialog">')
    expect(out).toMatch(/<textarea[^>]*required=""/)
  })

  it('anúncio vendido mostra o aviso e desativa o contato', () => {
    const out = render({ status: 'sold' })
    expect(out).toContain(`<p class="vehicle-sold" role="status">${en('cl.soldBanner')}</p>`)
    const button = out.match(/<button[^>]*aria-haspopup="dialog"[^>]*>/)?.[0] ?? ''
    expect(button).toContain('disabled=""')
  })
})

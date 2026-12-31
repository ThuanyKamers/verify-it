import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { mockDetails } from '../lib/mockListing'
import { seedState } from '../lib/seed'
import { maskPlate } from '../lib/validation'
import type { Listing } from '../lib/verify'
import { ClassifiedPage } from './ClassifiedPage'

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey, vars?: Record<string, string | number>) => esc(translate('en', key, vars))

const listings = seedState().listings
const byId = (checkId: string) => listings.find((l) => l.checkId === checkId)!
const civic = byId('VI-7K3P9Q') // Honda Civic no olx.pt
const gs = byId('VI-W9G5OX') // BMW R 1250 GS no olx.pt

// Sem localStorage (ambiente Node), o I18nProvider usa o idioma padrão: inglês.
const render = (l: Listing) => renderToStaticMarkup(<I18nProvider><ClassifiedPage listing={l} /></I18nProvider>)

describe('ClassifiedPage', () => {
  it('mostra a marca do site, o título, o preço em euros e o código do anúncio', () => {
    const out = render(civic)
    const d = mockDetails(civic)
    expect(out).toContain('data-site="olx"')
    expect(out).toContain('<strong class="cl-brand">OLX</strong>')
    expect(out).toContain(`<h1>${esc(`${civic.make} ${civic.model} ${civic.year}`)}</h1>`)
    expect(out).toContain(`<p class="cl-price">${esc(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(d.price))}</p>`)
    expect(out).toContain(en('cl.code', { code: civic.checkId }))
    expect(out).toContain(`<strong>${esc(d.seller)}</strong>`)
  })

  it('lista os detalhes com a placa mascarada, nunca a placa completa', () => {
    const out = render(civic)
    expect(out).toContain(`<dt>${en('cl.plate')}</dt><dd>${esc(maskPlate(civic.plate))}</dd>`)
    expect(out).toContain(`<dt>${en('cl.year')}</dt><dd>${civic.year}</dd>`)
    expect(out).not.toContain(civic.plate)
  })

  it('usa a categoria de carros ou de motos no caminho da página', () => {
    expect(render(civic)).toContain(`${en('cl.category')} › ${esc(civic.make)}`)
    expect(render(gs)).toContain(`${en('cl.category.moto')} › ${esc(gs.make)}`)
  })

  it('avisa que o veículo foi vendido só quando o anúncio está vendido', () => {
    expect(render(civic)).not.toContain(en('cl.soldBanner'))
    expect(render({ ...civic, status: 'sold' })).toContain(`<p class="cl-sold" role="status">${en('cl.soldBanner')}</p>`)
  })

  it('num site desconhecido mostra o próprio domínio como marca', () => {
    const out = render({ ...civic, site: 'carros.example.com' })
    expect(out).toContain('data-site="generic"')
    expect(out).toContain('<strong class="cl-brand">carros.example.com</strong>')
  })
})

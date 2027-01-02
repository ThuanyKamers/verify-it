import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { mockDetails } from '../lib/mockListing'
import { photoFor } from '../lib/photos'
import { seedState } from '../lib/seed'
import { maskPlate } from '../lib/validation'
import type { Listing } from '../lib/verify'
import { MobileDePage } from './MobileDePage'

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey, vars?: Record<string, string | number>) => esc(translate('en', key, vars))

const listings = seedState().listings
const byId = (checkId: string) => listings.find((l) => l.checkId === checkId)!
const corolla = byId('VI-R8TW3E') // Toyota Corolla no mobile.de, 7 itens de equipamento
const golf = byId('VI-G8K3LN') // VW Golf 8 no mobile.de, 5 itens de equipamento
const gs = byId('VI-W4G8RS') // BMW R 1250 GS no mobile.de
/** Carro sem foto real: a galeria cai nas quatro ilustrações. */
const noPhoto: Listing = { ...golf, make: 'Fiat', model: 'Uno' }

// Sem localStorage (ambiente Node), o I18nProvider usa o idioma padrão: inglês.
const render = (l: Listing) => renderToStaticMarkup(<I18nProvider><MobileDePage listing={l} /></I18nProvider>)
const eur = (n: number) => esc(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n))

describe('MobileDePage', () => {
  it('mostra a marca, o título, o preço em euros e o vendedor', () => {
    const out = render(corolla)
    const d = mockDetails(corolla)
    expect(out).toContain('<strong class="mo-logo">mobile.de</strong>')
    expect(out).toContain(`<h1>${esc(corolla.make)} ${esc(corolla.model)}</h1>`)
    expect(out).toContain(`<p class="mo-price">${eur(d.price)}</p>`)
    expect(out).toContain(`<p class="mo-price-big">${eur(d.price)}</p>`)
    expect(out).toContain(`<p class="mo-seller-name">${esc(d.seller)}</p>`)
  })

  it('lista os dados técnicos com a placa mascarada, nunca a placa completa', () => {
    const out = render(corolla)
    expect(out).toContain(`<dt>${en('cl.plate')}</dt><dd>${esc(maskPlate(corolla.plate))}</dd>`)
    expect(out).toContain(`<dt>${en('mo.owners')}</dt><dd>${mockDetails(corolla).owners}</dd>`)
    expect(out).not.toContain(corolla.plate)
  })

  it('usa a categoria de carros ou de motos nos dados técnicos', () => {
    expect(render(corolla)).toContain(`<dt>${en('mo.category')}</dt><dd>${en('mo.cat.car')}</dd>`)
    expect(render(gs)).toContain(`<dt>${en('mo.category')}</dt><dd>${en('mo.cat.moto')}</dd>`)
  })

  it('com foto real mostra o crédito, 1/1 e setas desativadas', () => {
    expect(photoFor(corolla)).toBeDefined()
    const out = render(corolla)
    expect(out).toContain('<img')
    expect(out).toContain('mo-credit')
    expect(out).not.toContain('mo-thumbs')
    expect(out).toContain('</svg>1/1</span>')
    expect(out.match(/class="mo-arrow[^"]*"[^>]*disabled=""/g)).toHaveLength(2)
  })

  it('sem foto mostra as quatro ilustrações com miniaturas e setas ativas', () => {
    expect(photoFor(noPhoto)).toBeUndefined()
    const out = render(noPhoto)
    expect(out).not.toContain('<img')
    expect(out).toContain('</svg>1/4</span>')
    for (let n = 1; n <= 4; n++) expect(out).toContain(`aria-label="${en('mp.photo', { n, total: 4 })}"`)
    expect(out.match(/aria-current="true"/g)).toHaveLength(1)
    expect(out).not.toMatch(/class="mo-arrow[^"]*"[^>]*disabled=""/)
  })

  it('mostra só 6 itens de equipamento e o botão "mostrar mais" quando há mais', () => {
    const many = render(corolla)
    expect(mockDetails(corolla).features.length).toBeGreaterThan(6)
    expect(many.match(/<ul class="mo-features">(.*?)<\/ul>/)![1].match(/<li>/g)).toHaveLength(6)
    expect(many).toContain(`>${en('mo.showMore')}</button>`)

    const few = render(golf)
    expect(few.match(/<ul class="mo-features">(.*?)<\/ul>/)![1].match(/<li>/g)).toHaveLength(mockDetails(golf).features.length)
    expect(few).not.toContain(en('mo.showMore'))
  })

  it('avisa que o veículo foi vendido só quando o anúncio está vendido', () => {
    expect(render(corolla)).not.toContain(en('cl.soldBanner'))
    expect(render({ ...corolla, status: 'sold' })).toContain(`<p class="cl-sold" role="status">${en('cl.soldBanner')}</p>`)
  })
})

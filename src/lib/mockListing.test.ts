import { describe as group, expect, it } from 'vitest'
import { MARKET_SITE } from './market'
import { describe, displaySite, listingHref, mockDetails, SITE_NAMES, siteLabel, siteTheme } from './mockListing'
import { seedState } from './seed'
import type { Listing } from './verify'

const base = seedState().listings.find((l) => l.plate === 'B KM 4821') as Listing

group('siteTheme', () => {
  it('recognises each supported marketplace by its domain', () => {
    expect(siteTheme(MARKET_SITE)).toBe('verifyit')
    expect(siteTheme('www.facebook.com')).toBe('facebook')
    expect(siteTheme('www.kleinanzeigen.de')).toBe('kleinanzeigen')
    expect(siteTheme('suchen.mobile.de')).toBe('mobilede')
    expect(siteTheme('www.autoscout24.de')).toBe('autoscout24')
    expect(siteTheme('www.standvirtual.com')).toBe('standvirtual')
    expect(siteTheme('www.leboncoin.fr')).toBe('leboncoin')
    expect(siteTheme('olx.pt')).toBe('olx')
    expect(siteTheme('www.webmotors.com.br')).toBe('webmotors')
    expect(siteTheme('carro.mercadolivre.com.br')).toBe('mercadolivre')
  })

  it('falls back to the generic theme for unknown sites', () => {
    expect(siteTheme('example.com')).toBe('generic')
  })
})

group('site names', () => {
  it('shows the Verify It marketplace by name and other sites by domain', () => {
    expect(displaySite(MARKET_SITE)).toBe(SITE_NAMES.verifyit)
    expect(displaySite('olx.pt')).toBe('olx.pt')
  })

  it('uses the name buyers know for each site', () => {
    expect(siteLabel('www.facebook.com')).toBe('Facebook Marketplace')
    expect(siteLabel('carro.mercadolivre.com.br')).toBe('Mercado Livre')
    expect(siteLabel('www.webmotors.com.br')).toBe('Webmotors')
    expect(siteLabel('www.standvirtual.com')).toBe('Standvirtual')
    expect(siteLabel('suchen.mobile.de')).toBe('mobile.de')
    expect(siteLabel('example.com')).toBe('example.com')
  })
})

group('listingHref', () => {
  it('opens the marketplace page for Verify It listings and the copy page for other sites', () => {
    expect(listingHref({ checkId: 'abc', site: MARKET_SITE })).toBe(`${import.meta.env.BASE_URL}#/market/abc`)
    expect(listingHref({ checkId: 'abc', site: 'olx.pt' })).toBe(`${import.meta.env.BASE_URL}#/listing/abc`)
  })
})

group('mockDetails', () => {
  it('uses the per-model details for a known sample plate', () => {
    const d = mockDetails({ ...base, ad: undefined })
    expect(d.city).toBe('Berlin')
    expect(d.description).toBe('mp.desc.civic')
  })

  it('falls back to generic details for an unknown plate', () => {
    const d = mockDetails({ ...base, plate: 'XX 0000', ad: undefined })
    expect(d.description).toBe('mp.desc.generic')
  })

  it('lets the seller ad override the invented details, ignoring empty fields', () => {
    const d = mockDetails({ ...base, ad: { price: 12345, city: undefined } })
    expect(d.price).toBe(12345)
    expect(d.city).toBe('Berlin')
  })
})

group('describe', () => {
  const t = (key: string) => `t:${key}`

  it('prefers the description the seller wrote', () => {
    const d = mockDetails({ ...base, ad: { descriptionText: 'Meu carro' } })
    expect(describe(d, t)).toBe('Meu carro')
  })

  it('translates the sample description otherwise', () => {
    const d = mockDetails({ ...base, ad: undefined })
    expect(describe(d, t)).toBe('t:mp.desc.civic')
  })
})

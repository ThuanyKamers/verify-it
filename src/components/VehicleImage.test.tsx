import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate } from '../i18n'
import { photoFor, photoSrc } from '../lib/photos'
import { CarGallery } from './CarGallery'
import { PhotoCredit, VehicleImage } from './VehicleImage'

// Sem localStorage (ambiente Node), o I18nProvider usa o idioma padrão: inglês.
const html = (node: React.ReactNode) => renderToStaticMarkup(<I18nProvider>{node}</I18nProvider>)
const civic = photoFor({ make: 'Honda', model: 'Civic' })!

describe('VehicleImage', () => {
  it('mostra a foto real com texto alternativo e carregamento preguiçoso', () => {
    const out = html(<VehicleImage photo={civic} alt="Honda Civic 2020" body="#c00" sky={0} />)
    expect(out).toContain('<img')
    expect(out).toContain(`src="${photoSrc(civic)}"`)
    expect(out).toContain('alt="Honda Civic 2020"')
    expect(out).toContain('loading="lazy"')
  })

  it('usa a ilustração quando não há foto', () => {
    const out = html(<VehicleImage alt="Fiat Uno" body="#c00" sky={0} />)
    expect(out).not.toContain('<img')
    expect(out).toContain('<svg')
  })
})

describe('PhotoCredit', () => {
  it('credita o autor e a licença com links que abrem em nova aba', () => {
    const out = html(<PhotoCredit photo={civic} />)
    expect(out).toContain(translate('en', 'photo.by'))
    expect(out).toContain(`href="${civic.sourceUrl}"`)
    expect(out).toContain(`>${civic.author}</a>`)
    expect(out).toContain(`href="${civic.licenseUrl}"`)
    expect(out).toContain(`>${civic.license}</a>`)
    expect(out.match(/rel="noopener noreferrer/g)).toHaveLength(2)
    expect(out).toContain('Wikimedia Commons')
  })
})

describe('CarGallery', () => {
  it('com foto real mostra só a foto e o crédito, sem setas', () => {
    const out = html(<CarGallery label="Honda Civic" body="#c00" sky={0} photo={civic} />)
    expect(out).toContain('aria-label="Honda Civic"')
    expect(out).toContain('<img')
    expect(out).toContain(civic.author)
    expect(out).not.toContain('mp-arrow')
  })

  it('sem foto mostra as quatro vistas com setas e miniaturas acessíveis', () => {
    const out = html(<CarGallery label="Fiat Uno" body="#c00" sky={0} />)
    expect(out).toContain(`aria-label="${translate('en', 'mp.prev')}"`)
    expect(out).toContain(`aria-label="${translate('en', 'mp.next')}"`)
    for (let n = 1; n <= 4; n++) expect(out).toContain(`aria-label="${translate('en', 'mp.photo', { n, total: 4 })}"`)
    expect(out.match(/aria-current="true"/g)).toHaveLength(1)
    expect(out).toContain(translate('en', 'mp.photoNote'))
  })
})

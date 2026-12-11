import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider } from '../i18n'
import { PLATE_COUNTRIES, PLATES, type PlateCountry } from '../lib/validation'
import { PlateInput } from './PlateInput'

const render = (country: PlateCountry, invalid = false) =>
  renderToStaticMarkup(
    <I18nProvider>
      <PlateInput value="" onChange={() => {}} country={country} onCountryChange={() => {}} label="Plate" invalid={invalid} hint="Optional" />
    </I18nProvider>,
  )

describe('campo de placa', () => {
  it('oferece todos os países no seletor', () => {
    const html = render('DE')
    for (const c of PLATE_COUNTRIES) expect(html).toContain(`value="${c}"`)
  })

  it.each(PLATE_COUNTRIES)('mostra o exemplo de %s como placeholder', (country) => {
    expect(render(country)).toContain(`placeholder="${PLATES[country].example}"`)
  })

  it.each([
    ['DE', 'D'],
    ['IT', 'I'],
    ['ES', 'E'],
    ['NL', 'NL'],
  ] as const)('desenha a faixa da UE com a letra do país (%s)', (country, code) => {
    expect(render(country)).toMatch(new RegExp(`class="plate-band"[^>]*>.*</svg>${code}</span>`))
  })

  it('usa a faixa do Mercosul no Brasil, sem a faixa da UE', () => {
    const html = render('BR')
    expect(html).toContain('plate-mercosul')
    expect(html).not.toContain('plate-band')
  })

  it('marca o campo inválido e liga a dica ao campo', () => {
    const html = render('NL', true)
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('plate-invalid')
    expect(html).toMatch(/aria-describedby="([^"]+)-hint".*id="\1-hint"/)
  })
})

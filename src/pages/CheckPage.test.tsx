import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { seedState } from '../lib/seed'
import { CheckPage } from './CheckPage'

const html = renderToStaticMarkup(
  <I18nProvider>
    <CheckPage state={seedState()} update={() => {}} reset={() => {}} />
  </I18nProvider>,
)

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey) => esc(translate('en', key))

describe('CheckPage', () => {
  it('mostra o título e o texto de apoio da consulta', () => {
    expect(html).toContain(`<h1>${en('check.title')}</h1>`)
    expect(html).toContain(`<p class="lead">${en('check.lead')}</p>`)
  })

  it('exige um link válido no campo do anúncio', () => {
    const input = html.match(/<input type="url"[^>]*>/)?.[0] ?? ''
    expect(input).toContain('inputMode="url"')
    expect(input).toContain('required=""')
    expect(input).toContain(`placeholder="${en('check.urlPlaceholder')}"`)
  })

  it('envia o formulário pelo botão de consulta', () => {
    expect(html).toContain(`<button class="button button-primary" type="submit">${en('check.submit')}</button>`)
  })

  it('leva ao marketplace pelo link de navegação', () => {
    expect(html).toContain(`<a class="button" href="#/market">${en('check.browse')}</a>`)
  })

  it('oferece os três exemplos como botões que não enviam o formulário', () => {
    for (const key of ['check.example.verified', 'check.example.cloned', 'check.example.unknown'] as const) {
      expect(html).toContain(`<button type="button" class="text-button">${en(key)}</button>`)
    }
  })

  it('não mostra resultado antes da primeira consulta', () => {
    expect(html).not.toContain(en('check.example.verified') + '</h2>')
    expect(html).not.toMatch(/role="alert"/)
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import { HowPage } from './HowPage'

const html = renderToStaticMarkup(
  <I18nProvider>
    <HowPage />
  </I18nProvider>,
)

describe('HowPage', () => {
  it('mostra os três passos sem o número no título', () => {
    for (const step of ['seller', 'check', 'buyer']) {
      const title = translate('en', `how.${step}.title` as MessageKey).replace(/^\d+\.\s*/, '')
      expect(html).toContain(`<h2>${title}</h2>`)
    }
    expect(html.match(/<ol class="steps">.*?<\/ol>/s)?.[0].match(/<li>/g)).toHaveLength(3)
  })

  it('abre todas as fontes em nova aba com rel seguro', () => {
    const links = html.match(/<a [^>]*>/g) ?? []
    expect(links.length).toBeGreaterThanOrEqual(4)
    for (const link of links) {
      expect(link).toMatch(/href="https:\/\//)
      expect(link).toContain('target="_blank"')
      expect(link).toContain('rel="noopener noreferrer"')
    }
  })

  it('calcula as porcentagens da pesquisa sobre 15 respostas', () => {
    expect(html).toContain('>80%</span>') // 12 de 15 viram tentativa de golpe
    expect(html).toContain('>20%</span>') // 3 de 15 caíram no golpe
    expect(html).toContain('>100%</dd>') // 15 de 15 usariam o serviço
  })

  it('desenha as barras proporcionais e repete o valor para o leitor de tela', () => {
    expect(html).toContain('style="width:64%"')
    expect(html).toContain('style="width:31%"')
    expect(html).toContain('style="width:5%"')
    expect(html).toContain('<span class="bar-track" aria-hidden="true">')
    expect(html).toMatch(/<span class="visually-hidden">: 64%<\/span>/)
  })

  it('deixa cada barra focável para mostrar a dica pelo teclado', () => {
    expect(html).toMatch(/<li tabindex="0" data-tip="64%">/)
  })
})

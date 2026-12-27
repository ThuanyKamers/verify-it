import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, MESSAGES, translate, type MessageKey } from '../i18n'
import { AuthPage } from './AuthPage'

const html = renderToStaticMarkup(
  <I18nProvider>
    <AuthPage onAuthenticated={() => {}} />
  </I18nProvider>,
)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey) => esc(translate('en', key))

describe('AuthPage', () => {
  it('abre na aba de entrar, com o comprador selecionado', () => {
    expect(html).toContain(`<button type="button" aria-pressed="true">${en('auth.signinTab')}</button>`)
    expect(html).toContain(`<button type="button" aria-pressed="false">${en('auth.signupTab')}</button>`)
    expect(html).toMatch(new RegExp(`aria-pressed="true"><strong>${en('login.buyer')}</strong>`))
  })

  it('dá um nome ao grupo de abas para o leitor de tela', () => {
    expect(html).toContain(`role="group" aria-label="${esc(translate('en', 'auth.signinTab') + ' / ' + translate('en', 'auth.signupTab'))}"`)
  })

  it('pede só e-mail e senha atual ao entrar', () => {
    expect(html).toContain('type="email" autoComplete="email"')
    expect(html).toContain('type="password" autoComplete="current-password"')
    expect(html).not.toContain('autoComplete="name"')
    expect(html).not.toContain('type="checkbox"')
  })

  it('não pede documentos do vendedor nem mostra erro antes do envio', () => {
    expect(html).not.toContain('<fieldset')
    expect(html).not.toContain('role="alert"')
  })

  it('habilita o botão de entrar', () => {
    expect(html).toContain(`<button type="submit">${en('auth.submitSignin')}</button>`)
  })

  it('tem mensagem traduzida para cada erro de conta, em todos os idiomas', () => {
    const codes = ['invalidEmail', 'weakPassword', 'emailInUse', 'missingDocuments', 'invalidCredentials', 'invalidCode', 'generic']
    for (const messages of Object.values(MESSAGES)) {
      for (const code of codes) {
        expect(messages[`auth.err.${code}` as MessageKey], code).toBeTruthy()
      }
    }
  })
})

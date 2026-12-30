import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider, translate, type MessageKey } from '../i18n'
import type { Account } from '../lib/auth'
import { seedState } from '../lib/seed'
import type { AppState, Listing, LogEntry } from '../lib/verify'
import { ActivityPage } from './ActivityPage'

/** Mesmo escape que o React aplica ao texto renderizado. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
const en = (key: MessageKey, vars?: Record<string, string | number>) => esc(translate('en', key, vars))

const base = seedState()
const first = base.listings[0]

const seller: Account = { id: 'acc-1', name: 'Ana', email: 'ana@example.com', role: 'seller', twoFactor: false, verification: 'pending', notifyBy: 'email' }

/** Renderiza a página de atividade com o estado do seed, trocando o que for preciso. */
function render(account: Account | null = seller, patch: Partial<AppState> = {}) {
  const state: AppState = { ...base, ...patch }
  return renderToStaticMarkup(
    <I18nProvider>
      <ActivityPage state={state} update={() => {}} reset={() => {}} account={account} onAccountChange={() => {}} />
    </I18nProvider>,
  )
}

const draft = (vehicleReview?: Listing['vehicleReview']): Listing[] => [{ ...first, status: 'draft', vehicleReview }, ...base.listings.slice(1)]

describe('ActivityPage', () => {
  it('lista todos os anúncios do estado e avisa que o histórico está vazio', () => {
    const out = render()
    expect(out).toContain(`<h1>${en('activity.title')}</h1>`)
    for (const l of base.listings) expect(out).toContain(`<code>${l.checkId}</code>`)
    expect(out).toContain(en('activity.empty'))
  })

  it('não mostra o cartão da conta sem vendedor logado', () => {
    const out = render(null)
    expect(out).not.toContain(en('activity.account'))
    expect(out).not.toContain(en('activity.account.approve'))
  })

  it('mostra a situação da conta e o canal de aviso escolhido', () => {
    expect(render()).toContain(en('activity.account.pending'))
    expect(render()).toContain(en('activity.account.byEmail'))
    const out = render({ ...seller, verification: 'approved', notifyBy: 'sms' })
    expect(out).toContain(en('activity.account.approved'))
    expect(out).toContain(en('activity.account.bySms'))
    expect(render({ ...seller, verification: 'rejected' })).toContain(en('activity.account.rejected'))
  })

  it('bloqueia a conferência e a publicação do rascunho enquanto o vendedor não é aprovado', () => {
    const out = render(seller, { listings: draft() })
    expect(out).toContain(en('activity.vehicle.pending'))
    expect(out).toContain(`disabled="" title="${en('activity.needSeller')}"`)
    expect(out).toMatch(new RegExp(`<button type="button" disabled="">${en('activity.publish')}</button>`))
  })

  it('libera publicar quando vendedor e veículo estão aprovados', () => {
    const out = render({ ...seller, verification: 'approved' }, { listings: draft('approved') })
    expect(out).toContain(en('activity.vehicle.approved'))
    expect(out).not.toContain(en('activity.vehicle.approve'))
    expect(out).toContain(`<button type="button">${en('activity.publish')}</button>`)
  })

  it('traduz o resultado de cada entrada do histórico', () => {
    const log: LogEntry[] = [
      { id: '1', at: '2026-12-01T10:00:00.000Z', type: 'check', site: 'olx.pt', result: 'verified' },
      { id: '2', at: '2026-12-01T11:00:00.000Z', type: 'report', site: 'olx.pt', result: first.checkId },
      { id: '3', at: '2026-12-01T12:00:00.000Z', type: 'sold', site: 'olx.pt', result: first.checkId },
    ]
    const out = render(seller, { log })
    expect(out).not.toContain(en('activity.empty'))
    expect(out).toContain(`<td>${en('status.verified')}</td>`)
    expect(out).toContain(`<td>${en('log.report')}</td>`)
    expect(out).toContain(`<td>${first.checkId}</td>`)
  })
})

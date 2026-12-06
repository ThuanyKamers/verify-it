import { Leaders } from './Leaders'
import { displaySite, listingHref } from '../lib/mockListing'
import { useI18n, type MessageKey } from '../i18n'
import { maskPlate } from '../lib/validation'
import type { CheckResult } from '../lib/verify'

interface Props {
  result: CheckResult
  /** Placa digitada pelo comprador (vazia quando a consulta foi só pelo link). */
  plate: string
  /** O comprador já denunciou este link nesta consulta. */
  reported: boolean
  onReport: () => void
  /** Leva o comprador ao campo da placa para refazer a consulta. */
  onFocusPlate: () => void
  /** Muda a cada consulta para que o carimbo "bata" de novo, mesmo com o mesmo resultado. */
  run?: number
}

/** Resultado de uma consulta: verificado, possível golpe ou não verificado. */
export function CheckReport({ result, plate, reported, onReport, onFocusPlate, run = 0 }: Props) {
  const { t, locale } = useI18n()
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale)
  const risky = result.status !== 'verified' && result.status !== 'invalid'
  // Todos os anúncios verificados do veículo, incluindo o que está sendo consultado.
  const official = result.status === 'verified' && result.listing ? [result.listing, ...result.related] : result.related

  return (
    <article className={`report report-${result.status}`} role="status" aria-live="polite">
      <h2 key={run} className="stamp">{t(`status.${result.status}` as MessageKey)}</h2>
      <p className="report-body">{t(`result.${result.status}.body` as MessageKey)}</p>

      {risky && (
        <ul className="reasons">
          {result.reasons.map((r) => (
            <li key={r}>{t(`reason.${r}` as MessageKey, { n: result.reportCount })}</li>
          ))}
        </ul>
      )}

      {result.status === 'verified' && result.listing && (
        <>
          <Leaders
            rows={[
              { label: t('result.vehicle'), value: `${result.listing.make} ${result.listing.model} ${result.listing.year}` },
              { label: t('result.plate'), value: maskPlate(result.listing.plate) },
              { label: t('result.site'), value: displaySite(result.listing.site) },
              { label: t('result.verifiedOn'), value: date(result.listing.createdAt) },
              { label: t('result.checkId'), value: <code>{result.listing.checkId}</code> },
            ]}
          />
          {result.reportCount > 0 && <p className="warning">{t('result.reportsWarning', { n: result.reportCount })}</p>}
        </>
      )}

      {official.length > 0 && (
        <div className="report-part">
          <h3>{t('result.related')}</h3>
          <ul className="plain-list">
            {official.map((l) => (
              <li key={l.checkId}>
                <a href={listingHref(l)} target="_blank" rel="noopener noreferrer">{displaySite(l.site)}</a>, {l.make} {l.model} {l.year}
                {l.checkId === result.listing?.checkId && result.status === 'verified' && <> ({t('result.thisListing')})</>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.status === 'scam' && (
        <>
          <div className="report-part report-steps">
            <h3>{t('result.scam.steps')}</h3>
            <ol>
              <li>{t('result.scam.step1')}</li>
              <li>{t('result.scam.step2')}</li>
              <li>{t(official.length ? 'result.scam.step3' : 'result.scam.step3none')}</li>
            </ol>
          </div>
          {reported ? (
            <p className="confirmation">{t('result.reported')}</p>
          ) : (
            <button type="button" className="button button-danger-solid" onClick={onReport}>{t('result.report')}</button>
          )}
        </>
      )}

      {result.status === 'unverified' && (
        <>
          <div className="report-part">
            <h3>{t('result.unverified.how')}</h3>
            <ul className="plain-list">
              <li>{t('result.unverified.how1')}</li>
              {!plate.trim() && <li>{t('result.unverified.how2')}</li>}
              <li>{t('result.tips.1')}</li>
              <li>{t('result.tips.2')}</li>
            </ul>
            {!plate.trim() && (
              <button type="button" className="button" onClick={onFocusPlate}>{t('result.unverified.withPlate')}</button>
            )}
          </div>
          {reported ? (
            <p className="confirmation">{t('result.reported')}</p>
          ) : (
            <p className="report-quiet">
              {t('result.unverified.suspicious')}{' '}
              <button type="button" className="text-button" onClick={onReport}>{t('result.report')}</button>
            </p>
          )}
        </>
      )}
    </article>
  )
}

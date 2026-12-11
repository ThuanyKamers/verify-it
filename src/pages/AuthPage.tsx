import { useState, type FormEvent } from 'react'
import { useI18n, type MessageKey } from '../i18n'
import { getAuthProvider, isValidTwoFactorCode, type Account, type AuthErrorCode, type AuthResult, type NotifyChannel } from '../lib/auth'
import { missingDocuments, SELLER_DOCUMENTS, type DocumentFiles, type DocumentKind } from '../lib/documents'
import type { Role } from '../lib/session'

/** Erros com mensagem própria; os demais usam a mensagem genérica. */
const AUTH_ERRORS: AuthErrorCode[] = ['invalidEmail', 'weakPassword', 'emailInUse', 'missingDocuments', 'invalidCredentials', 'invalidCode']

/** Tela de conta: criar conta, entrar e segundo fator (2FA). */
export function AuthPage({ onAuthenticated }: { onAuthenticated: (account: Account) => void }) {
  const { t } = useI18n()
  const auth = getAuthProvider()

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('buyer')
  const [enable2fa, setEnable2fa] = useState(false)
  const [documents, setDocuments] = useState<DocumentFiles>({})
  const [notifyBy, setNotifyBy] = useState<NotifyChannel>('email')
  const [phone, setPhone] = useState('')
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<AuthErrorCode | null>(null)
  const [busy, setBusy] = useState(false)

  // O vendedor comprova a identidade no cadastro; o comprador não precisa.
  const needDocs = mode === 'signup' && role === 'seller'
  const docsMissing = missingDocuments(documents, SELLER_DOCUMENTS)
  const setDocument = (kind: DocumentKind, fileName: string) => setDocuments((d) => ({ ...d, [kind]: fileName }))

  function resolve(res: AuthResult) {
    setBusy(false)
    if (res.status === 'ok') onAuthenticated(res.account)
    else if (res.status === 'two_factor') setChallengeId(res.challenge.id)
    else setError(res.error)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const res =
      mode === 'signup'
        ? await auth.signUp({
            name,
            email,
            password,
            role,
            enableTwoFactor: enable2fa,
            documents: role === 'seller' ? documents : undefined,
            ...(role === 'seller' ? { notifyBy, phone: notifyBy === 'sms' ? phone : undefined } : {}),
          })
        : await auth.signIn({ email, password })
    resolve(res)
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault()
    if (!challengeId) return
    setError(null)
    setBusy(true)
    resolve(await auth.verifyTwoFactor({ challengeId, code }))
  }

  const errorText = error ? t(AUTH_ERRORS.includes(error) ? (`auth.err.${error}` as MessageKey) : 'auth.err.generic') : null

  if (challengeId) {
    return (
      <section className="welcome">
        <div className="welcome-copy">
          <h1 className="display">{t('hero.title')}</h1>
          <p className="lead">{t('hero.lede')}</p>
        </div>
        <form className="form sheet" onSubmit={onVerify}>
          <h2>{t('auth.twoFaTitle')}</h2>
          <p className="muted">{t('auth.twoFaLead')}</p>
          <label className="field">
            {t('auth.code')}
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
            />
          </label>
          {errorText && <p className="muted small" role="alert">{errorText}</p>}
          <button type="submit" disabled={busy || !isValidTwoFactorCode(code)}>{t('auth.verify')}</button>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setChallengeId(null)
              setCode('')
              setError(null)
            }}
          >
            {t('auth.back')}
          </button>
        </form>
      </section>
    )
  }

  return (
    <section className="welcome">
      <div className="welcome-copy">
        <h1 className="display">{t('hero.title')}</h1>
        <p className="lead">{t('hero.lede')}</p>
      </div>

      <form className="form sheet" onSubmit={onSubmit}>
        <div className="lang-switch" role="group" aria-label={t('auth.signinTab') + ' / ' + t('auth.signupTab')}>
          <button type="button" aria-pressed={mode === 'signin'} onClick={() => { setMode('signin'); setError(null) }}>{t('auth.signinTab')}</button>
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => { setMode('signup'); setError(null) }}>{t('auth.signupTab')}</button>
        </div>

        <div className="role-buttons">
          <button type="button" className="role" aria-pressed={role === 'buyer'} onClick={() => setRole('buyer')}>
            <strong>{t('login.buyer')}</strong>
            <span>{t('login.buyerDesc')}</span>
          </button>
          <button type="button" className="role" aria-pressed={role === 'seller'} onClick={() => setRole('seller')}>
            <strong>{t('login.seller')}</strong>
            <span>{t('login.sellerDesc')}</span>
          </button>
        </div>

        {mode === 'signup' && (
          <label className="field">
            {t('auth.name')}
            <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}
        <label className="field">
          {t('login.email')}
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth.email.placeholder')} />
        </label>
        <label className="field">
          {t('login.password')}
          <input
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {mode === 'signup' && (
          <label className="check">
            <input type="checkbox" checked={enable2fa} onChange={(e) => setEnable2fa(e.target.checked)} />
            {t('auth.enable2fa')}
          </label>
        )}

        {needDocs && (
          <fieldset className="docs">
            <legend>{t('auth.docsTitle')}</legend>
            <p className="docs-lead">{t('auth.docsLead')}</p>
            <ul className="docs-list">
              {SELLER_DOCUMENTS.map((kind) => {
                const file = documents[kind]
                return (
                  <li key={kind} className={file ? 'doc doc-done' : 'doc'}>
                    <span className="doc-mark" aria-hidden="true">{file ? '✓' : ''}</span>
                    <div className="doc-text">
                      <strong>{t(`doc.${kind}`)}</strong>
                      <small>{file ?? t(`doc.${kind}.hint`)}</small>
                    </div>
                    <label className="button button-quiet doc-upload">
                      {file ? t('auth.docReplace') : t('auth.docChoose')}
                      <span className="visually-hidden">: {t(`doc.${kind}`)}</span>
                      <input
                        type="file"
                        className="visually-hidden"
                        accept={kind === 'selfie' ? 'image/*' : 'application/pdf,image/*'}
                        capture={kind === 'selfie' ? 'user' : undefined}
                        onChange={(e) => setDocument(kind, e.target.files?.[0]?.name ?? '')}
                      />
                    </label>
                  </li>
                )
              })}
            </ul>
          </fieldset>
        )}

        {needDocs && (
          <fieldset className="docs">
            <legend>{t('auth.notifyTitle')}</legend>
            <label className="check">
              <input type="radio" name="notifyBy" checked={notifyBy === 'email'} onChange={() => setNotifyBy('email')} />
              {t('auth.notifyEmail')}
            </label>
            <label className="check">
              <input type="radio" name="notifyBy" checked={notifyBy === 'sms'} onChange={() => setNotifyBy('sms')} />
              {t('auth.notifySms')}
            </label>
            {notifyBy === 'sms' && (
              <label className="field">
                {t('auth.phone')}
                <input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('auth.phone.placeholder')} />
              </label>
            )}
          </fieldset>
        )}

        {errorText && (
          <div className="alert" role="alert">
            <p>{errorText}</p>
            {mode === 'signin' && error === 'invalidCredentials' && (
              <p className="small">
                {t('auth.noAccountHint')}{' '}
                <button type="button" className="text-button" onClick={() => { setMode('signup'); setError(null) }}>{t('auth.goSignup')}</button>
              </p>
            )}
          </div>
        )}
        <button type="submit" disabled={busy || (needDocs && docsMissing.length > 0)}>{mode === 'signup' ? t('auth.submitSignup') : t('auth.submitSignin')}</button>
        <p className="muted small">{t('auth.demo')}</p>
      </form>
    </section>
  )
}

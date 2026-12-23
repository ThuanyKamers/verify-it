import { afterEach, describe, expect, it, vi } from 'vitest'
import { remoteAuth } from './remoteAuth'

const account = { id: 'a1', name: 'Fulana', email: 'fulana@example.com', role: 'buyer', twoFactor: false }

function stubFetch(handler: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const spy = vi.fn(async (url: string, init: RequestInit) => handler(url, init))
  vi.stubGlobal('fetch', spy)
  return spy
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('remoteAuth: rotas e corpo da requisição', () => {
  it('tira barras finais do endpoint e manda POST com JSON', async () => {
    const spy = stubFetch(() => json({ account }))
    const input = { email: 'fulana@example.com', password: 'x' }
    await remoteAuth({ endpoint: '/api/auth//' }).signIn(input)

    const [url, init] = spy.mock.calls[0]
    expect(url).toBe('/api/auth/signin')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(input))
  })

  it('cada ação usa a sua rota', async () => {
    const spy = stubFetch(() => json({ account }))
    const auth = remoteAuth({ endpoint: '/api/auth' })
    await auth.signUp({ name: 'F', email: 'f@example.com', password: 'senhaforte1', role: 'buyer' })
    await auth.verifyTwoFactor({ challengeId: 'c1', code: '123456' })
    await auth.signOut()
    await auth.currentAccount()

    expect(spy.mock.calls.map(([url]) => url)).toEqual([
      '/api/auth/signup',
      '/api/auth/2fa/verify',
      '/api/auth/signout',
      '/api/auth/me',
    ])
    // signOut e /me não mandam corpo.
    expect(spy.mock.calls[2][1].body).toBeUndefined()
    expect(spy.mock.calls[3][1].body).toBeUndefined()
  })
})

describe('remoteAuth: tradução das respostas', () => {
  it.each([
    [409, 'emailInUse'],
    [401, 'invalidCredentials'],
    [422, 'invalidCode'],
    [500, 'error'],
    [403, 'error'],
  ])('status %i vira o erro %s', async (status, error) => {
    stubFetch(() => new Response('', { status }))
    const result = await remoteAuth({ endpoint: '/api/auth' }).signIn({ email: 'x@y.com', password: 'x' })
    expect(result).toEqual({ status: 'error', error })
  })

  it('erro de rede vira erro genérico', async () => {
    stubFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    const result = await remoteAuth({ endpoint: '/api/auth' }).signIn({ email: 'x@y.com', password: 'x' })
    expect(result).toEqual({ status: 'error', error: 'error' })
  })

  it('resposta 200 sem JSON válido vira erro genérico', async () => {
    stubFetch(() => new Response('<html>', { status: 200 }))
    const result = await remoteAuth({ endpoint: '/api/auth' }).signIn({ email: 'x@y.com', password: 'x' })
    expect(result).toEqual({ status: 'error', error: 'error' })
  })

  it('conta com formato inesperado não é aceita', async () => {
    stubFetch(() => json({ account: { id: 'a1', email: 'x@y.com', role: 'admin' } }))
    const result = await remoteAuth({ endpoint: '/api/auth' }).signIn({ email: 'x@y.com', password: 'x' })
    expect(result).toEqual({ status: 'error', error: 'error' })
  })

  it('método de 2FA desconhecido cai para totp', async () => {
    stubFetch(() => json({ twoFactor: { challengeId: 'c9', method: 'pombo-correio' } }))
    const result = await remoteAuth({ endpoint: '/api/auth' }).signIn({ email: 'x@y.com', password: 'x' })
    expect(result).toEqual({ status: 'two_factor', challenge: { id: 'c9', method: 'totp' } })
  })

  it('verifyTwoFactor com código errado (422) vira invalidCode', async () => {
    stubFetch(() => new Response('', { status: 422 }))
    const result = await remoteAuth({ endpoint: '/api/auth' }).verifyTwoFactor({ challengeId: 'c1', code: '000000' })
    expect(result).toEqual({ status: 'error', error: 'invalidCode' })
  })
})

describe('remoteAuth: sessão', () => {
  it('currentAccount devolve a conta da sessão', async () => {
    stubFetch(() => json({ account }))
    expect(await remoteAuth({ endpoint: '/api/auth' }).currentAccount()).toEqual(account)
  })

  it('currentAccount devolve null sem sessão, com conta inválida ou sem rede', async () => {
    const auth = remoteAuth({ endpoint: '/api/auth' })
    stubFetch(() => new Response('', { status: 401 }))
    expect(await auth.currentAccount()).toBeNull()
    stubFetch(() => json({ account: { id: 1 } }))
    expect(await auth.currentAccount()).toBeNull()
    stubFetch(() => {
      throw new TypeError('offline')
    })
    expect(await auth.currentAccount()).toBeNull()
  })

  it('signOut ignora erro de rede', async () => {
    stubFetch(() => {
      throw new TypeError('offline')
    })
    await expect(remoteAuth({ endpoint: '/api/auth' }).signOut()).resolves.toBeUndefined()
  })

  it('aborta a requisição depois do timeout', async () => {
    vi.useFakeTimers()
    stubFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
        }),
    )
    const pending = remoteAuth({ endpoint: '/api/auth', timeoutMs: 1000 }).signIn({ email: 'x@y.com', password: 'x' })
    await vi.advanceTimersByTimeAsync(1000)
    expect(await pending).toEqual({ status: 'error', error: 'error' })
  })
})

import { test, expect } from 'vitest'
import { Api } from '../src/'

test('setBaseURL()', () => {
  expect(Api.BASE_URL).toBe('https://airlst.app/api')

  Api.setBaseURL('https://abc.com')

  expect(Api.BASE_URL).toBe('https://abc.com')
})

test('setCompanyApiKey()', () => {
  expect(Api.API_KEY).toBeUndefined()

  Api.setApiKey('abc')

  expect(Api.API_KEY).toBe('abc')
})

test('getRequestHeaders()', () => {
  Api.setApiKey('abc')
  Api.setLocale('zyx')

  expect(Api.getRequestHeaders()).toStrictEqual({
    'content-type': 'application/json',
    accept: 'application/json',
    'x-api-key': 'abc',
    'accept-language': 'zyx',
  })
})

test('sendRequest()', async () => {
  Api.setApiKey('abc')

  fetch.mockResponse(JSON.stringify({ data: { a: 'b' } }))
  const response = await Api.sendRequest('/whatever')

  expect(response.data).toStrictEqual({ a: 'b' })
  expect(fetch.requests().length).toEqual(1)
  expect(fetch.requests()[0].url).toEqual(Api.BASE_URL + '/whatever')

  const headers = Array.from(fetch.requests()[0].headers.entries())
  expect(headers.length).toEqual(4)
  expect(Api.getRequestHeaders()).toStrictEqual(
    headers.reduce((carry, item) => {
      carry[item[0]] = item[1]
      return carry
    }, {}),
  )
})

test('sendRequest() throws exception', async () => {
  Api.setApiKey('abc')

  fetch.mockResponse('{}', { status: 400, ok: false })

  try {
    await Api.sendRequest('/')
  } catch (response) {
    expect(response.status).toEqual(400)
  }
})

test('sendRequest() keeps the default headers when the caller adds a header', async () => {
  Api.setApiKey('abc')
  Api.setLocale('de-DE')

  fetch.mockResponse(JSON.stringify({ data: {} }))
  await Api.sendRequest('/whatever', {
    method: 'post',
    headers: { 'Idempotency-Key': 'key-1' },
  })

  const request = fetch.requests()[0]
  expect(request.method).toEqual('POST')
  expect(request.headers.get('idempotency-key')).toEqual('key-1')
  expect(request.headers.get('x-api-key')).toEqual('abc')
  expect(request.headers.get('accept')).toEqual('application/json')
  expect(request.headers.get('accept-language')).toEqual('de-DE')
})

test('sendRawRequest() returns the raw response and lets the caller override a default header', async () => {
  Api.setApiKey('abc')

  fetch.mockResponse('%PDF-1.7', {
    headers: { 'content-type': 'application/pdf' },
  })
  const response = await Api.sendRawRequest('/document', {
    headers: { accept: 'application/pdf' },
  })

  expect(await response.text()).toEqual('%PDF-1.7')
  const request = fetch.requests()[0]
  expect(request.headers.get('accept')).toEqual('application/pdf')
  expect(request.headers.get('x-api-key')).toEqual('abc')
})

test('sendRawRequest() throws the response when the status is not 2xx', async () => {
  fetch.mockResponse('{}', { status: 409 })

  await expect(Api.sendRawRequest('/document')).rejects.toMatchObject({
    status: 409,
  })
})

test('sendRawRequest() merges a Headers instance into the default headers', async () => {
  Api.setApiKey('abc')

  fetch.mockResponse('{}')
  await Api.sendRawRequest('/whatever', {
    headers: new Headers({ 'Idempotency-Key': 'key-1' }),
  })

  const request = fetch.requests()[0]
  expect(request.headers.get('idempotency-key')).toEqual('key-1')
  expect(request.headers.get('x-api-key')).toEqual('abc')
  expect(request.headers.get('accept')).toEqual('application/json')
})

test('sendRawRequest() merges a tuple array into the default headers', async () => {
  Api.setApiKey('abc')

  fetch.mockResponse('{}')
  await Api.sendRawRequest('/whatever', {
    headers: [['Idempotency-Key', 'key-1']],
  })

  const request = fetch.requests()[0]
  expect(request.headers.get('idempotency-key')).toEqual('key-1')
  expect(request.headers.get('x-api-key')).toEqual('abc')
})

test('sendRawRequest() replaces a default header that the caller sends capitalised', async () => {
  Api.setApiKey('abc')

  fetch.mockResponse('%PDF-1.7')
  await Api.sendRawRequest('/document', {
    headers: { Accept: 'application/pdf' },
  })

  const request = fetch.requests()[0]
  expect(request.headers.get('accept')).toEqual('application/pdf')
  expect(request.headers.get('x-api-key')).toEqual('abc')
})

test('sendRequest() calls sendRawRequest() on its own class', async () => {
  const Custom = class extends Api {
    public static BASE_URL = 'https://custom.example/api'
  }

  fetch.mockResponse(JSON.stringify({ data: {} }))
  await Custom.sendRequest('/whatever')

  expect(fetch.requests()[0].url).toEqual('https://custom.example/api/whatever')
})

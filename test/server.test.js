import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handleRequest } from '../src/server.js'

function request(url, method = 'GET') {
  const response = {
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
    },
    end(payload) {
      this.body = JSON.parse(payload)
    },
  }
  handleRequest({ url, method }, response)
  return response
}

test('GET /healthz retorna 200 e o estado da API', () => {
  const response = request('/healthz')
  assert.equal(response.status, 200)
  assert.deepEqual(response.body, { status: 'ok' })
})

test('converte entre Celsius, Fahrenheit e Kelvin', () => {
  for (const [value, from, to, result] of [
    [100, 'c', 'f', 212], [32, 'f', 'c', 0], [0, 'c', 'k', 273.15],
    [273.15, 'k', 'f', 32], [-40, 'f', 'c', -40], [0.1, 'f', 'f', 0.1],
  ]) {
    const response = request(`/convert?value=${value}&from=${from}&to=${to}`)
    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { value, from, to, result })
  }
})

test('rejeita parâmetros inválidos e resultados não finitos', () => {
  for (const query of [
    'from=c&to=f', 'value=%20&from=c&to=f', 'value=0xff&from=c&to=f',
    'value=Infinity&from=c&to=f', 'value=0&from=toString&to=f',
    'value=0&from=c&to=x', 'value=1.7e308&from=c&to=f',
  ]) {
    const response = request(`/convert?${query}`)
    assert.equal(response.status, 400)
    assert.equal(typeof response.body.error, 'string')
  }
})

test('retorna 404 para rota desconhecida e 405 para método não permitido', () => {
  const missing = request('/missing')
  assert.equal(missing.status, 404)
  const invalidMethod = request('/healthz', 'POST')
  assert.equal(invalidMethod.status, 405)
  assert.equal(invalidMethod.headers.Allow, 'GET')
})

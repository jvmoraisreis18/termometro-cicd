import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

const scales = {
  c: { toCelsius: value => value, fromCelsius: value => value },
  f: {
    toCelsius: value => (value - 32) * (5 / 9),
    fromCelsius: value => value * (9 / 5) + 32,
  },
  k: {
    toCelsius: value => value - 273.15,
    fromCelsius: value => value + 273.15,
  },
}

function reply(response, status, body, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers })
  response.end(JSON.stringify(body))
}

export function handleRequest(request, response) {
  if (!request.url?.startsWith('/')) {
    return reply(response, 400, { error: 'Use uma rota iniciada por /.' })
  }

  const { pathname, searchParams } = new URL(`http://localhost${request.url}`)

  if (pathname !== '/healthz' && pathname !== '/convert') {
    return reply(response, 404, { error: 'Rota não encontrada.' })
  }

  if (request.method !== 'GET') {
    return reply(response, 405, { error: 'Use GET.' }, { Allow: 'GET' })
  }

  if (pathname === '/healthz') {
    return reply(response, 200, { status: 'ok' })
  }

  const input = searchParams.get('value')?.trim()
  const value = Number(input)
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  if (!input || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input)
      || !Number.isFinite(value) || !Object.hasOwn(scales, from) || !Object.hasOwn(scales, to)) {
    return reply(response, 400, { error: 'Informe um número decimal em value e use c, f ou k em from e to.' })
  }

  const celsius = scales[from].toCelsius(value)
  const result = from === to ? value : scales[to].fromCelsius(celsius)
  if (!Number.isFinite(result)) {
    return reply(response, 400, { error: 'Resultado fora do intervalo numérico.' })
  }

  return reply(response, 200, { value, from, to, result })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000)
  const server = createServer(handleRequest)
  server.listen(port, '0.0.0.0', () => console.log(`API escutando na porta ${server.address().port}`))
  process.on('SIGTERM', () => server.close())
}

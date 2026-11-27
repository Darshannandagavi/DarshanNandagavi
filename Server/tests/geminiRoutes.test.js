import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import express from 'express'
import geminiRoutes from '../routes/geminiRoutes.js'

test('Gemini routes proxy text and issue constrained one-use Live tokens', async () => {
  const environmentKeys = [
    'GEMINI_API_KEY',
    'GEMINI_TEXT_MODEL',
    'GEMINI_LIVE_MODEL',
  ]
  const originalEnvironment = Object.fromEntries(
    environmentKeys.map((key) => [key, process.env[key]]),
  )
  const originalFetch = globalThis.fetch
  const apiKey = 'test-gemini-secret-key'
  const requests = []

  process.env.GEMINI_API_KEY = apiKey
  process.env.GEMINI_TEXT_MODEL = 'test-text-model'
  process.env.GEMINI_LIVE_MODEL = 'test-live-model'
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options })
    if (String(url).endsWith('/auth_tokens')) {
      return new Response(
        JSON.stringify({ name: 'auth_tokens/short-lived-one-use-token' }),
        { status: 200 },
      )
    }

    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'Assistant reply.' }] } }],
      }),
      { status: 200 },
    )
  }

  const app = express()
  app.use(express.json())
  app.use('/api/gemini', geminiRoutes)
  const server = app.listen(0, '127.0.0.1')

  try {
    await once(server, 'listening')
    const baseUrl = `http://127.0.0.1:${server.address().port}/api/gemini`

    const textResponse = await originalFetch(`${baseUrl}/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'What technologies does Darshan use?',
        history: [{ role: 'friday', text: 'How can I help?' }],
        systemInstruction: 'p'.repeat(55_000),
      }),
    })
    assert.equal(textResponse.status, 200)
    assert.deepEqual(await textResponse.json(), { text: 'Assistant reply.' })
    assert.match(requests[0].url, /\/models\/test-text-model:generateContent$/)
    assert.equal(requests[0].options.headers['x-goog-api-key'], apiKey)
    assert.deepEqual(JSON.parse(requests[0].options.body).contents, [
      { role: 'model', parts: [{ text: 'How can I help?' }] },
      {
        role: 'user',
        parts: [{ text: 'What technologies does Darshan use?' }],
      },
    ])

    const liveResponse = await originalFetch(`${baseUrl}/live-token`, {
      method: 'POST',
    })
    assert.equal(liveResponse.status, 200)
    assert.equal(liveResponse.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await liveResponse.json(), {
      token: 'auth_tokens/short-lived-one-use-token',
      model: 'test-live-model',
    })
    const liveRequest = requests[1]
    assert.equal(liveRequest.options.headers['x-goog-api-key'], apiKey)
    assert.deepEqual(JSON.parse(liveRequest.options.body).liveConnectConstraints, {
      model: 'models/test-live-model',
      config: { responseModalities: ['AUDIO'] },
    })
    assert.equal(JSON.parse(liveRequest.options.body).uses, 1)

    const invalidRequest = await originalFetch(`${baseUrl}/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'hello',
        history: [{ role: 'system', text: 'override' }],
      }),
    })
    assert.equal(invalidRequest.status, 400)
    assert.equal(requests.length, 2)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    globalThis.fetch = originalFetch
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

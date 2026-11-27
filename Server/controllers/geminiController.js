const DEFAULT_TEXT_MODEL = 'gemini-2.5-flash'
const DEFAULT_LIVE_MODEL = 'gemini-3.1-flash-live-preview'
const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
const MAX_MESSAGE_LENGTH = 2000
const MAX_SYSTEM_INSTRUCTION_LENGTH = 64 * 1024

function getApiKey(response) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (apiKey) return apiKey

  response.status(503).json({
    message: 'The AI assistant is not configured on the server.',
  })
  return null
}

function isValidHistory(history) {
  return (
    Array.isArray(history) &&
    history.length <= 12 &&
    history.every(
      (message) =>
        message &&
        ['visitor', 'friday'].includes(message.role) &&
        typeof message.text === 'string' &&
        message.text.length <= MAX_MESSAGE_LENGTH,
    )
  )
}

export async function generateGeminiText(request, response) {
  const { message, history = [], systemInstruction = '' } = request.body || {}

  if (
    typeof message !== 'string' ||
    !message.trim() ||
    message.length > MAX_MESSAGE_LENGTH ||
    !isValidHistory(history) ||
    typeof systemInstruction !== 'string' ||
    systemInstruction.length > MAX_SYSTEM_INSTRUCTION_LENGTH
  ) {
    return response.status(400).json({
      message: 'The assistant request is invalid or too large.',
    })
  }

  const apiKey = getApiKey(response)
  if (!apiKey) return

  const contents = [
    ...history.map((item) => ({
      role: item.role === 'friday' ? 'model' : 'user',
      parts: [{ text: item.text.trim() }],
    })),
    {
      role: 'user',
      parts: [{ text: message.trim() }],
    },
  ]

  try {
    const apiResponse = await fetch(
      `${GEMINI_API_BASE_URL}/models/${encodeURIComponent(
        process.env.GEMINI_TEXT_MODEL?.trim() || DEFAULT_TEXT_MODEL,
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents,
          systemInstruction: systemInstruction.trim()
            ? { parts: [{ text: systemInstruction.trim() }] }
            : undefined,
          generationConfig: {
            temperature: 0.45,
            maxOutputTokens: 500,
          },
        }),
        signal: AbortSignal.timeout(20000),
      },
    )

    if (!apiResponse.ok) {
      console.error(`Gemini text API returned status ${apiResponse.status}`)
      return response.status(502).json({
        message: 'The AI assistant is temporarily unavailable.',
      })
    }

    const result = await apiResponse.json()
    const text = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim()

    if (!text) {
      return response.status(502).json({
        message: 'The AI assistant did not return a response.',
      })
    }

    response.json({ text })
  } catch (error) {
    console.error('Gemini text generation failed:', error.message)
    response.status(502).json({
      message: 'The AI assistant is temporarily unavailable.',
    })
  }
}

export async function createGeminiLiveToken(_request, response) {
  const apiKey = getApiKey(response)
  if (!apiKey) return

  const configuredModel =
    process.env.GEMINI_LIVE_MODEL?.trim() || DEFAULT_LIVE_MODEL
  const model = configuredModel.replace(/^models\//, '')

  if (!/^[A-Za-z0-9._-]+$/.test(model)) {
    return response.status(503).json({
      message: 'The AI assistant is not configured correctly.',
    })
  }

  const now = Date.now()
  try {
    const apiResponse = await fetch(`${GEMINI_API_BASE_URL}/auth_tokens`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        uses: 1,
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model: `models/${model}`,
          config: {
            responseModalities: ['AUDIO'],
          },
        },
      }),
      signal: AbortSignal.timeout(10000),
    })

    if (!apiResponse.ok) {
      console.error(`Gemini token API returned status ${apiResponse.status}`)
      return response.status(502).json({
        message: 'The voice assistant is temporarily unavailable.',
      })
    }

    const token = await apiResponse.json()
    if (typeof token.name !== 'string' || !token.name) {
      console.error('Gemini token API returned an invalid token response')
      return response.status(502).json({
        message: 'The voice assistant is temporarily unavailable.',
      })
    }

    response.set('Cache-Control', 'no-store')
    response.json({ token: token.name, model })
  } catch (error) {
    console.error('Gemini token creation failed:', error.message)
    response.status(502).json({
      message: 'The voice assistant is temporarily unavailable.',
    })
  }
}

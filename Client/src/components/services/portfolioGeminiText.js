import { portfolioApiUrl } from '../../context/PortfolioContext'

function normalizeResponseText(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([.,!?;:])/g, '$1')
    .replace(
      /([.,!?;:])(?=[A-Za-z0-9])/g,
      '$1 ',
    )
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function createConversationContents(messages) {
  return messages
    .filter((message) => message?.text?.trim())
    .slice(-12)
    .map((message) => ({
      role: message.role === 'friday' ? 'friday' : 'visitor',
      text: message.text.trim(),
    }))
}

export async function sendPortfolioTextMessage({
  message,
  history = [],
  systemInstruction,
}) {
  const cleanMessage = String(message || '').trim()

  if (!cleanMessage) {
    throw new Error('Please enter a message.')
  }

  const contents = createConversationContents([
    ...history,
    {
      role: 'visitor',
      text: cleanMessage,
    },
  ])

  const response = await fetch(`${portfolioApiUrl}/gemini/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: cleanMessage,
      history: contents.slice(0, -1),
      systemInstruction,
    }),
  })

  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.message || 'The AI assistant is temporarily unavailable.')
  }

  const responseText = normalizeResponseText(result.text)

  if (!responseText) {
    throw new Error(
      'Friday did not return a response. Please try again.',
    )
  }

  return responseText
}
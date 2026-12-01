// AI service connecting the frontend to the Express backend
export class NotConnectedError extends Error {
  constructor(message = 'No AI service is connected yet.') {
    super(message)
    this.name = 'NotConnectedError'
  }
}

const BACKEND_CHAT_URL = 'http://localhost:5000/api/chat'

/**
 * @param {{ message: string, language: 'en' | 'ta', history: Array<{role: string, text: string}> }} input
 * @returns {Promise<string>} Luffy's reply
 */
export async function askLuffy({ message, language, history }) {
  try {
    const response = await fetch(BACKEND_CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, language, history }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `Server responded with status ${response.status}`)
    }

    const data = await response.json()
    if (!data.reply) {
      throw new Error('Empty response received from AI service.')
    }

    return data.reply
  } catch (error) {
    // If backend is unreachable or connection fails, throw NotConnectedError so the UI gracefully handles it
    if (
      error.name === 'TypeError' ||
      error.message?.includes('fetch') ||
      error.message?.includes('NetworkError') ||
      error.message?.includes('Failed to fetch')
    ) {
      throw new NotConnectedError('Could not connect to backend server at http://localhost:5000.')
    }
    throw error
  }
}

// Backward-compatible alias
export const askPriya = askLuffy

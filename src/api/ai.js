import { apiDelete, apiGet, apiPost } from './client'

export function fetchAIContext() {
  return apiGet('/api/ai/context')
}

export function listAIConversations() {
  return apiGet('/api/ai/conversations')
}

export function createAIConversation(title = '') {
  return apiPost('/api/ai/conversations', title ? { title } : {})
}

export function getAIConversation(conversationId) {
  return apiGet(`/api/ai/conversations/${encodeURIComponent(conversationId)}`)
}

export function deleteAIConversation(conversationId) {
  return apiDelete(`/api/ai/conversations/${encodeURIComponent(conversationId)}`)
}

export function sendAIChatMessage({ conversationId = null, message }) {
  const payload = { message }
  if (conversationId) {
    payload.conversation_id = conversationId
  }
  return apiPost('/api/ai/chat', payload)
}

export function submitAIFeedback({ messageId, conversationId = null, rating, comment = '' }) {
  return apiPost('/api/ai/feedback', {
    message_id: messageId,
    conversation_id: conversationId,
    rating,
    comment
  })
}

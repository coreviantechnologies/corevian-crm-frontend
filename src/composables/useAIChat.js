import { computed, ref } from 'vue'
import {
  createAIConversation,
  deleteAIConversation,
  fetchAIContext,
  getAIConversation,
  listAIConversations,
  sendAIChatMessage,
  submitAIFeedback
} from '../api/ai'

const ALLOWED_COMPONENT_TYPES = new Set(['kpi', 'table', 'chart', 'list', 'links'])

export function sanitizeComponents(components) {
  if (!Array.isArray(components)) return []
  return components.filter((c) => c && typeof c === 'object' && ALLOWED_COMPONENT_TYPES.has(c.type))
}

function classifyError(message = '') {
  const lower = String(message).toLowerCase()
  if (
    lower.includes('credentials') ||
    lower.includes('model') ||
    lower.includes('ai service') ||
    lower.includes('timed out') ||
    lower.includes('temporarily unavailable') ||
    lower.includes('temporarily busy') ||
    lower.includes('disabled')
  ) {
    return 'bedrock_unavailable'
  }
  if (lower.includes('access denied') || lower.includes('permission') || lower.includes('403')) {
    return 'permission_denied'
  }
  return 'error'
}

export function useAIChat() {
  const isOpen = ref(false)
  const isExpanded = ref(false)
  const showHistory = ref(false)

  const contextLoading = ref(false)
  const aiEnabled = ref(false)
  const readOnly = ref(true)
  const userContext = ref(null)
  const suggestions = ref([])

  const conversations = ref([])
  const activeConversationId = ref(null)
  const messages = ref([])
  const sending = ref(false)
  const loadingHistory = ref(false)

  const errorMessage = ref('')
  const errorKind = ref('')
  const lastFailedMessage = ref('')

  const hasMessages = computed(() => messages.value.length > 0)

  async function loadContext() {
    contextLoading.value = true
    try {
      const data = await fetchAIContext()
      aiEnabled.value = Boolean(data?.ai_enabled)
      readOnly.value = data?.read_only !== false
      userContext.value = data?.user || null
      suggestions.value = Array.isArray(data?.suggestions) ? data.suggestions : []
      if (aiEnabled.value) {
        await refreshConversations()
      }
    } catch {
      aiEnabled.value = false
    } finally {
      contextLoading.value = false
    }
  }

  async function refreshConversations() {
    if (!aiEnabled.value) return
    try {
      const data = await listAIConversations()
      conversations.value = Array.isArray(data?.conversations) ? data.conversations : []
    } catch {
      // Non-fatal when opening chat
    }
  }

  function openChat() {
    isOpen.value = true
    if (aiEnabled.value && !conversations.value.length) {
      refreshConversations()
    }
  }

  function closeChat() {
    isOpen.value = false
  }

  function toggleChat() {
    if (isOpen.value) closeChat()
    else openChat()
  }

  function toggleExpanded() {
    isExpanded.value = !isExpanded.value
  }

  async function startNewConversation() {
    errorMessage.value = ''
    errorKind.value = ''
    lastFailedMessage.value = ''
    activeConversationId.value = null
    messages.value = []
    showHistory.value = false
    try {
      if (aiEnabled.value) {
        const res = await createAIConversation()
        if (res?.conversation?.conversation_id) {
          activeConversationId.value = res.conversation.conversation_id
          await refreshConversations()
        }
      }
    } catch {
      // Chat can still create conversation lazily on first message
    }
  }

  async function selectConversation(conversationId) {
    if (!conversationId) return
    loadingHistory.value = true
    errorMessage.value = ''
    errorKind.value = ''
    try {
      const data = await getAIConversation(conversationId)
      activeConversationId.value = conversationId
      const loaded = Array.isArray(data?.messages) ? data.messages : []
      messages.value = loaded.map((m) => ({
        message_id: m.message_id,
        role: m.role,
        content: m.content,
        components: sanitizeComponents(m.components),
        sources: Array.isArray(m.sources) ? m.sources : [],
        metadata: m.response_metadata || {},
        created_at: m.created_at,
        feedback: null
      }))
      showHistory.value = false
    } catch (err) {
      errorMessage.value = err?.message || 'Unable to load conversation.'
      errorKind.value = 'error'
    } finally {
      loadingHistory.value = false
    }
  }

  async function removeConversation(conversationId) {
    if (!conversationId) return
    try {
      await deleteAIConversation(conversationId)
      conversations.value = conversations.value.filter((c) => c.conversation_id !== conversationId)
      if (activeConversationId.value === conversationId) {
        activeConversationId.value = null
        messages.value = []
      }
    } catch (err) {
      errorMessage.value = err?.message || 'Unable to delete conversation.'
      errorKind.value = 'error'
    }
  }

  async function clearCurrentConversation() {
    if (activeConversationId.value) {
      await removeConversation(activeConversationId.value)
    } else {
      messages.value = []
    }
    errorMessage.value = ''
    errorKind.value = ''
    lastFailedMessage.value = ''
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim()
    if (!text || sending.value) return

    errorMessage.value = ''
    errorKind.value = ''
    lastFailedMessage.value = ''

    const tempId = `local_${Date.now()}`
    messages.value.push({
      message_id: tempId,
      role: 'user',
      content: text,
      components: [],
      sources: [],
      metadata: {},
      created_at: new Date().toISOString()
    })

    sending.value = true
    try {
      const data = await sendAIChatMessage({
        conversationId: activeConversationId.value,
        message: text
      })
      if (data?.conversation_id) {
        activeConversationId.value = data.conversation_id
      }
      messages.value.push({
        message_id: data?.message_id || `assistant_${Date.now()}`,
        role: 'assistant',
        content: data?.response?.text || '',
        components: sanitizeComponents(data?.response?.components),
        sources: Array.isArray(data?.sources) ? data.sources : [],
        metadata: data?.metadata || {},
        created_at: data?.metadata?.generated_at || new Date().toISOString(),
        feedback: null
      })
      await refreshConversations()
    } catch (err) {
      const msg = err?.message || 'Unable to reach Corevian AI. Please try again.'
      errorMessage.value = msg
      errorKind.value = classifyError(msg)
      lastFailedMessage.value = text
    } finally {
      sending.value = false
    }
  }

  async function retryLastMessage() {
    if (!lastFailedMessage.value || sending.value) return
    const text = lastFailedMessage.value
    // Remove the trailing failed user bubble before re-sending
    const last = messages.value[messages.value.length - 1]
    if (last && last.role === 'user' && last.content === text) {
      messages.value.pop()
    }
    await sendMessage(text)
  }

  async function sendFeedback(messageId, rating) {
    if (!messageId) return
    try {
      await submitAIFeedback({
        messageId,
        conversationId: activeConversationId.value,
        rating
      })
      const target = messages.value.find((m) => m.message_id === messageId)
      if (target) target.feedback = rating
    } catch {
      // Ignore silent feedback failure
    }
  }

  return {
    isOpen,
    isExpanded,
    showHistory,
    contextLoading,
    aiEnabled,
    readOnly,
    userContext,
    suggestions,
    conversations,
    activeConversationId,
    messages,
    sending,
    loadingHistory,
    errorMessage,
    errorKind,
    lastFailedMessage,
    hasMessages,
    loadContext,
    refreshConversations,
    openChat,
    closeChat,
    toggleChat,
    toggleExpanded,
    startNewConversation,
    selectConversation,
    removeConversation,
    clearCurrentConversation,
    sendMessage,
    retryLastMessage,
    sendFeedback
  }
}

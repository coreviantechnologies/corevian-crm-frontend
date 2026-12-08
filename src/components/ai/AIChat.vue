<template>
  <aside
    class="ai-drawer"
    :class="{ 'is-expanded': chat.isExpanded.value }"
    role="dialog"
    aria-label="Corevian AI Assistant"
  >
    <header class="ai-drawer__header">
      <div class="ai-brand">
        <div class="ai-brand__badge" aria-hidden="true">AI</div>
        <div>
          <div class="ai-brand__title-row">
            <strong>Corevian AI</strong>
            <span v-if="chat.readOnly.value" class="ai-readonly-pill">Read-Only</span>
          </div>
          <small>Live CRM Assistant</small>
        </div>
      </div>

      <div class="ai-header-actions">
        <button
          type="button"
          class="ai-hdr-btn"
          title="Conversation history"
          @click="chat.showHistory.value = !chat.showHistory.value"
        >
          History ({{ chat.conversations.value.length }})
        </button>
        <button
          type="button"
          class="ai-hdr-btn"
          title="New conversation"
          @click="chat.startNewConversation()"
        >
          New
        </button>
        <button
          v-if="chat.hasMessages.value"
          type="button"
          class="ai-hdr-btn"
          title="Clear conversation"
          @click="chat.clearCurrentConversation()"
        >
          Clear
        </button>
        <button
          type="button"
          class="ai-hdr-btn ai-expand-btn"
          :title="chat.isExpanded.value ? 'Compact view' : 'Expand view'"
          @click="chat.toggleExpanded()"
        >
          {{ chat.isExpanded.value ? '⤡' : '⤢' }}
        </button>
        <button
          type="button"
          class="ai-hdr-btn"
          aria-label="Close Corevian AI"
          @click="chat.closeChat()"
        >
          ✕
        </button>
      </div>
    </header>

    <!-- Conversation History Panel -->
    <section v-if="chat.showHistory.value" class="ai-history-panel">
      <div class="ai-history-panel__head">
        <strong>Recent Conversations</strong>
        <button type="button" class="ai-link-reset" @click="chat.showHistory.value = false">Back to chat</button>
      </div>
      <div v-if="!chat.conversations.value.length" class="ai-history-empty">
        No saved conversations yet. Start asking questions to create one.
      </div>
      <ul v-else class="ai-history-list">
        <li
          v-for="conv in chat.conversations.value"
          :key="conv.conversation_id"
          :class="{ active: conv.conversation_id === chat.activeConversationId.value }"
        >
          <button
            type="button"
            class="ai-history-item"
            @click="chat.selectConversation(conv.conversation_id)"
          >
            <strong>{{ conv.title || 'Conversation' }}</strong>
            <small>{{ formatDate(conv.updated_at) }}</small>
          </button>
          <button
            type="button"
            class="ai-history-del"
            aria-label="Delete conversation"
            @click="chat.removeConversation(conv.conversation_id)"
          >
            🗑
          </button>
        </li>
      </ul>
    </section>

    <!-- Main Chat Feed -->
    <div v-else ref="scrollRef" class="ai-drawer__body">
      <div v-if="chat.loadingHistory.value" class="ai-loading-skeleton">
        <div class="ai-skeleton-line"></div>
        <div class="ai-skeleton-line short"></div>
      </div>

      <section v-else-if="!chat.hasMessages.value" class="ai-welcome">
        <h3>Ask anything about your live CRM data</h3>
        <p>
          Responses are strictly scoped to your permissions
          <span v-if="chat.userContext.value?.role_name">
            (<strong>{{ chat.userContext.value.role_name }}</strong>)
          </span>
          and never modify CRM records.
        </p>

        <AISuggestions
          :suggestions="chat.suggestions.value"
          :user-context="chat.userContext.value"
          :disabled="chat.sending.value"
          @select="handleSend"
        />
      </section>

      <div v-else class="ai-messages-list">
        <AIMessage
          v-for="msg in chat.messages.value"
          :key="msg.message_id"
          :message="msg"
          @feedback="handleFeedback"
        />

        <div v-if="chat.sending.value" class="ai-typing-indicator" aria-live="polite">
          <span class="ai-dot"></span>
          <span class="ai-dot"></span>
          <span class="ai-dot"></span>
          <small>Querying CRM and analyzing...</small>
        </div>
      </div>

      <!-- Error / Bedrock Unavailable / Permission Denied Banner -->
      <div
        v-if="chat.errorMessage.value"
        class="ai-error-banner"
        :class="`ai-error-banner--${chat.errorKind.value}`"
        role="alert"
      >
        <div>
          <strong>
            {{
              chat.errorKind.value === 'bedrock_unavailable'
                ? 'AI Service Unavailable'
                : chat.errorKind.value === 'permission_denied'
                  ? 'Access Restricted'
                  : 'Request Failed'
            }}
          </strong>
          <p>{{ chat.errorMessage.value }}</p>
        </div>
        <button
          v-if="chat.lastFailedMessage.value"
          type="button"
          class="ai-retry-btn"
          :disabled="chat.sending.value"
          @click="chat.retryLastMessage()"
        >
          Retry
        </button>
      </div>
    </div>

    <AIMessageInput
      ref="inputRef"
      :disabled="chat.sending.value"
      @send="handleSend"
    />
  </aside>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import AIMessage from './AIMessage.vue'
import AIMessageInput from './AIMessageInput.vue'
import AISuggestions from './AISuggestions.vue'

const props = defineProps({
  chat: { type: Object, required: true }
})

const scrollRef = ref(null)
const inputRef = ref(null)

async function scrollToBottom() {
  await nextTick()
  if (scrollRef.value) {
    scrollRef.value.scrollTop = scrollRef.value.scrollHeight
  }
}

watch(
  () => [props.chat.messages.value.length, props.chat.sending.value],
  () => {
    scrollToBottom()
  }
)

async function handleSend(text) {
  await props.chat.sendMessage(text)
  await scrollToBottom()
}

function handleFeedback(messageId, rating) {
  props.chat.sendFeedback(messageId, rating)
}

function formatDate(val) {
  if (!val) return ''
  try {
    return new Date(val).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
}
</script>

<style scoped>
.ai-drawer {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 12px;
  bottom: 84px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
  display: flex;
  flex-direction: column;
  height: min(680px, calc(100vh - 110px));
  max-width: calc(100vw - 32px);
  overflow: hidden;
  position: fixed;
  right: 24px;
  transition: width 0.2s ease;
  width: 440px;
  z-index: 1200;
}

.ai-drawer.is-expanded {
  width: 720px;
}

.ai-drawer__header {
  align-items: center;
  background: linear-gradient(135deg, #0f172a, #1e3a8a);
  color: #ffffff;
  display: flex;
  justify-content: space-between;
  padding: 12px 14px;
  gap: 8px;
}

.ai-brand {
  align-items: center;
  display: flex;
  gap: 10px;
}

.ai-brand__badge {
  align-items: center;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 8px;
  display: flex;
  font-size: 12px;
  font-weight: 800;
  height: 34px;
  justify-content: center;
  width: 34px;
}

.ai-brand__title-row {
  align-items: center;
  display: flex;
  gap: 6px;
}

.ai-brand strong {
  font-size: 14px;
}

.ai-brand small {
  color: rgba(255, 255, 255, 0.78);
  display: block;
  font-size: 11px;
}

.ai-readonly-pill {
  background: rgba(16, 185, 129, 0.22);
  border: 1px solid rgba(16, 185, 129, 0.5);
  border-radius: 999px;
  color: #a7f3d0;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.4px;
  padding: 1px 6px;
  text-transform: uppercase;
}

.ai-header-actions {
  align-items: center;
  display: flex;
  gap: 5px;
}

.ai-hdr-btn {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  color: #ffffff;
  cursor: pointer;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
}

.ai-hdr-btn:hover {
  background: rgba(255, 255, 255, 0.22);
}

.ai-drawer__body,
.ai-history-panel {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
}

.ai-welcome h3 {
  color: var(--heading, #0f172a);
  font-size: 15px;
  margin: 0 0 6px;
}

.ai-welcome p {
  color: var(--muted, #65738a);
  font-size: 13px;
  margin: 0 0 14px;
}

.ai-messages-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ai-typing-indicator {
  align-items: center;
  background: var(--surface-soft, #f7f9fc);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  color: var(--muted, #65738a);
  display: inline-flex;
  gap: 6px;
  padding: 8px 12px;
  width: fit-content;
}

.ai-dot {
  animation: aiPulse 1.1s infinite ease-in-out;
  background: var(--primary, #2563eb);
  border-radius: 50%;
  height: 6px;
  width: 6px;
}

.ai-dot:nth-child(2) {
  animation-delay: 0.18s;
}

.ai-dot:nth-child(3) {
  animation-delay: 0.36s;
}

@keyframes aiPulse {
  0%, 80%, 100% { opacity: 0.25; transform: scale(0.85); }
  40% { opacity: 1; transform: scale(1.1); }
}

.ai-error-banner {
  align-items: center;
  background: var(--danger-bg, #fee2e2);
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: var(--danger-text, #991b1b);
  display: flex;
  gap: 10px;
  justify-content: space-between;
  margin-top: 12px;
  padding: 10px 12px;
}

.ai-error-banner--bedrock_unavailable {
  background: var(--warning-bg, #fff7db);
  border-color: #fde68a;
  color: var(--warning-text, #8a5b00);
}

.ai-error-banner strong {
  display: block;
  font-size: 12px;
}

.ai-error-banner p {
  font-size: 12px;
  margin: 2px 0 0;
}

.ai-retry-btn {
  background: #ffffff;
  border: 1px solid currentColor;
  border-radius: 6px;
  color: inherit;
  cursor: pointer;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 10px;
}

.ai-history-panel__head {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.ai-link-reset {
  background: none;
  border: 0;
  color: var(--primary, #2563eb);
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
}

.ai-history-empty {
  color: var(--muted, #65738a);
  font-size: 13px;
  padding: 20px 0;
  text-align: center;
}

.ai-history-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.ai-history-list li {
  align-items: center;
  background: var(--surface-soft, #f7f9fc);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  display: flex;
  gap: 6px;
  padding: 6px 8px;
}

.ai-history-list li.active {
  background: var(--primary-soft, #e8f0ff);
  border-color: var(--primary, #2563eb);
}

.ai-history-item {
  background: transparent;
  border: 0;
  cursor: pointer;
  flex: 1;
  text-align: left;
}

.ai-history-item strong {
  color: var(--text, #172033);
  display: block;
  font-size: 12px;
}

.ai-history-item small {
  color: var(--muted, #65738a);
  font-size: 11px;
}

.ai-history-del {
  background: transparent;
  border: 0;
  cursor: pointer;
  font-size: 13px;
  padding: 4px;
}

.ai-loading-skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ai-skeleton-line {
  background: #e2e8f0;
  border-radius: 6px;
  height: 18px;
  width: 100%;
}

.ai-skeleton-line.short {
  width: 65%;
}

@media (max-width: 767px) {
  .ai-drawer,
  .ai-drawer.is-expanded {
    border-radius: 0;
    bottom: 0;
    height: 100vh;
    max-width: 100vw;
    right: 0;
    width: 100vw;
  }

  .ai-expand-btn {
    display: none;
  }
}
</style>

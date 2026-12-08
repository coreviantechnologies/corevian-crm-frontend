<template>
  <article class="ai-message" :class="`ai-message--${message.role}`">
    <div class="ai-message__meta">
      <span class="ai-message__author">
        {{ message.role === 'user' ? 'You' : 'Corevian AI' }}
      </span>
      <div v-if="message.role === 'assistant'" class="ai-message__actions">
        <button
          type="button"
          class="ai-icon-btn"
          :title="copied ? 'Copied' : 'Copy response'"
          @click="copyText"
        >
          {{ copied ? 'Copied' : 'Copy' }}
        </button>
        <button
          type="button"
          class="ai-icon-btn"
          :class="{ active: message.feedback === 'up' }"
          title="Helpful"
          aria-label="Mark helpful"
          @click="$emit('feedback', message.message_id, 'up')"
        >
          👍
        </button>
        <button
          type="button"
          class="ai-icon-btn"
          :class="{ active: message.feedback === 'down' }"
          title="Not helpful"
          aria-label="Mark not helpful"
          @click="$emit('feedback', message.message_id, 'down')"
        >
          👎
        </button>
      </div>
    </div>

    <div class="ai-message__bubble">
      <div v-if="message.role === 'user'" class="ai-message__user-text">
        {{ message.content }}
      </div>

      <div v-else class="ai-message__assistant-text">
        <template v-for="(block, idx) in parsedBlocks" :key="idx">
          <h4 v-if="block.type === 'heading'" class="ai-md-heading">
            <template v-for="(span, sIdx) in block.spans" :key="sIdx">
              <strong v-if="span.bold">{{ span.text }}</strong>
              <code v-else-if="span.code">{{ span.text }}</code>
              <template v-else>{{ span.text }}</template>
            </template>
          </h4>
          <ul v-else-if="block.type === 'list'" class="ai-md-list">
            <li v-for="(item, iIdx) in block.items" :key="iIdx">
              <template v-for="(span, sIdx) in item" :key="sIdx">
                <strong v-if="span.bold">{{ span.text }}</strong>
                <code v-else-if="span.code">{{ span.text }}</code>
                <template v-else>{{ span.text }}</template>
              </template>
            </li>
          </ul>
          <p v-else class="ai-md-para">
            <template v-for="(span, sIdx) in block.spans" :key="sIdx">
              <strong v-if="span.bold">{{ span.text }}</strong>
              <code v-else-if="span.code">{{ span.text }}</code>
              <template v-else>{{ span.text }}</template>
            </template>
          </p>
        </template>
      </div>

      <AIResponseRenderer
        v-if="message.role === 'assistant' && message.components?.length"
        :components="message.components"
      />

      <footer v-if="message.role === 'assistant' && message.sources?.length" class="ai-sources">
        <span class="ai-sources__label">Sources:</span>
        <span
          v-for="(src, idx) in message.sources"
          :key="idx"
          class="ai-source-pill"
        >
          {{ src.description }} ({{ src.record_count }})
        </span>
      </footer>
    </div>
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import AIResponseRenderer from './AIResponseRenderer.vue'

const props = defineProps({
  message: { type: Object, required: true }
})

defineEmits(['feedback'])

const copied = ref(false)

function parseInline(text) {
  const spans = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0
  let match
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ text: text.slice(lastIndex, match.index) })
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      spans.push({ text: token.slice(2, -2), bold: true })
    } else if (token.startsWith('`') && token.endsWith('`')) {
      spans.push({ text: token.slice(1, -1), code: true })
    }
    lastIndex = regex.lastIndex
  }
  if (lastIndex < text.length) {
    spans.push({ text: text.slice(lastIndex) })
  }
  return spans.length ? spans : [{ text }]
}

const parsedBlocks = computed(() => {
  const raw = String(props.message?.content || '')
  const lines = raw.split(/\r?\n/)
  const blocks = []
  let currentList = null

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (currentList) {
        blocks.push(currentList)
        currentList = null
      }
      continue
    }
    if (/^#{1,4}\s+/.test(trimmed)) {
      if (currentList) {
        blocks.push(currentList)
        currentList = null
      }
      blocks.push({
        type: 'heading',
        spans: parseInline(trimmed.replace(/^#{1,4}\s+/, ''))
      })
      continue
    }
    if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const itemText = trimmed.replace(/^([-*•]|\d+\.)\s+/, '')
      if (!currentList) {
        currentList = { type: 'list', items: [] }
      }
      currentList.items.push(parseInline(itemText))
      continue
    }
    if (currentList) {
      blocks.push(currentList)
      currentList = null
    }
    blocks.push({
      type: 'paragraph',
      spans: parseInline(trimmed)
    })
  }
  if (currentList) blocks.push(currentList)
  return blocks
})

async function copyText() {
  try {
    await navigator.clipboard.writeText(String(props.message?.content || ''))
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    // Clipboard unavailable in some non-HTTPS test contexts
  }
}
</script>

<style scoped>
.ai-message {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ai-message--user {
  align-items: flex-end;
}

.ai-message--assistant {
  align-items: flex-start;
}

.ai-message__meta {
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: space-between;
  width: 100%;
}

.ai-message--user .ai-message__meta {
  justify-content: flex-end;
}

.ai-message__author {
  color: var(--muted, #65738a);
  font-size: 11px;
  font-weight: 700;
}

.ai-message__actions {
  display: flex;
  gap: 4px;
}

.ai-icon-btn {
  background: transparent;
  border: 1px solid var(--line, #dce3ee);
  border-radius: 5px;
  color: var(--muted, #65738a);
  cursor: pointer;
  font-size: 11px;
  padding: 2px 6px;
}

.ai-icon-btn:hover,
.ai-icon-btn.active {
  background: var(--primary-soft, #e8f0ff);
  border-color: var(--primary, #2563eb);
  color: var(--primary, #2563eb);
}

.ai-message__bubble {
  border-radius: 10px;
  max-width: 100%;
  padding: 10px 13px;
  word-break: break-word;
}

.ai-message--user .ai-message__bubble {
  background: var(--primary, #2563eb);
  color: #ffffff;
  max-width: 85%;
}

.ai-message--assistant .ai-message__bubble {
  background: var(--surface-soft, #f7f9fc);
  border: 1px solid var(--line, #dce3ee);
  color: var(--text, #172033);
  width: 100%;
}

.ai-message__user-text {
  font-size: 13px;
  line-height: 1.45;
  white-space: pre-wrap;
}

.ai-message__assistant-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  line-height: 1.5;
}

.ai-md-heading {
  color: var(--heading, #0f172a);
  font-size: 13px;
  font-weight: 700;
  margin: 4px 0 0;
}

.ai-md-para {
  margin: 0;
}

.ai-md-list {
  margin: 0;
  padding-left: 18px;
}

.ai-md-list li {
  margin-bottom: 3px;
}

.ai-message__assistant-text code {
  background: #e2e8f0;
  border-radius: 4px;
  font-size: 12px;
  padding: 1px 4px;
}

.ai-sources {
  align-items: center;
  border-top: 1px solid var(--line, #dce3ee);
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
  padding-top: 8px;
}

.ai-sources__label {
  color: var(--muted, #65738a);
  font-size: 11px;
  font-weight: 700;
}

.ai-source-pill {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 999px;
  color: var(--muted-strong, #46546a);
  font-size: 11px;
  padding: 2px 8px;
}
</style>

<template>
  <form class="ai-input-form" @submit.prevent="submit">
    <textarea
      ref="inputRef"
      v-model="draft"
      class="ai-input-textarea"
      rows="2"
      :maxlength="maxLength"
      :disabled="disabled"
      placeholder="Ask Corevian AI about sales, projects, finance, treasury, or HR..."
      aria-label="Ask Corevian AI"
      @keydown.enter.exact.prevent="submit"
    ></textarea>
    <div class="ai-input-footer">
      <small class="ai-input-hint">
        Enter to send · Shift+Enter for new line · {{ draft.length }}/{{ maxLength }}
      </small>
      <button
        type="submit"
        class="ai-send-btn"
        :disabled="disabled || !draft.trim()"
      >
        {{ disabled ? 'Thinking...' : 'Send' }}
      </button>
    </div>
  </form>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  disabled: { type: Boolean, default: false },
  maxLength: { type: Number, default: 2000 }
})

const emit = defineEmits(['send'])
const draft = ref('')
const inputRef = ref(null)

function submit() {
  const text = draft.value.trim()
  if (!text || props.disabled) return
  emit('send', text)
  draft.value = ''
}

defineExpose({
  focus: () => inputRef.value?.focus()
})
</script>

<style scoped>
.ai-input-form {
  background: var(--surface, #ffffff);
  border-top: 1px solid var(--line, #dce3ee);
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
}

.ai-input-textarea {
  background: var(--surface-soft, #f7f9fc);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  color: var(--text, #172033);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.45;
  outline: none;
  padding: 9px 11px;
  resize: none;
  width: 100%;
}

.ai-input-textarea:focus {
  background: var(--surface, #ffffff);
  border-color: var(--primary, #2563eb);
}

.ai-input-footer {
  align-items: center;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.ai-input-hint {
  color: var(--muted, #65738a);
  font-size: 11px;
}

.ai-send-btn {
  background: var(--primary, #2563eb);
  border: 0;
  border-radius: 7px;
  color: #ffffff;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  padding: 7px 14px;
  transition: background 0.15s;
}

.ai-send-btn:hover:not(:disabled) {
  background: var(--primary-dark, #1d4ed8);
}

.ai-send-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
</style>

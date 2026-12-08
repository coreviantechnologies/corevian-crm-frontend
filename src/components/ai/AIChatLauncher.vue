<template>
  <div v-if="chat.aiEnabled.value" class="ai-launcher-root">
    <AIChat v-if="chat.isOpen.value" :chat="chat" />

    <button
      type="button"
      class="ai-launcher-fab"
      :aria-expanded="chat.isOpen.value"
      aria-label="Open Corevian AI assistant"
      @click="chat.toggleChat()"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M12 2a9 9 0 0 0-9 9c0 2.02.67 3.88 1.8 5.38L3.5 21l4.84-1.26A8.96 8.96 0 0 0 12 20a9 9 0 0 0 0-18Zm-3 8h6v2H9v-2Zm0-3h6v2H9V7Zm0 6h4v2H9v-2Z"
          fill="currentColor"
        />
      </svg>
      <span>{{ chat.isOpen.value ? 'Close AI' : 'Corevian AI' }}</span>
    </button>
  </div>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAIChat } from '../../composables/useAIChat'
import AIChat from './AIChat.vue'

const route = useRoute()
const chat = useAIChat()

onMounted(() => {
  if (window.localStorage.getItem('lms_user')) {
    chat.loadContext()
  }
})

watch(
  () => route.path,
  () => {
    if (window.localStorage.getItem('lms_user') && !chat.userContext.value && !chat.contextLoading.value) {
      chat.loadContext()
    }
  }
)
</script>

<style scoped>
.ai-launcher-fab {
  align-items: center;
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  border: 0;
  border-radius: 999px;
  bottom: 22px;
  box-shadow: 0 12px 28px rgba(37, 99, 235, 0.35);
  color: #ffffff;
  cursor: pointer;
  display: inline-flex;
  font-size: 13px;
  font-weight: 700;
  gap: 8px;
  padding: 12px 18px;
  position: fixed;
  right: 24px;
  transition: transform 0.15s, box-shadow 0.15s;
  z-index: 1190;
}

.ai-launcher-fab:hover {
  box-shadow: 0 16px 34px rgba(37, 99, 235, 0.44);
  transform: translateY(-2px);
}
</style>

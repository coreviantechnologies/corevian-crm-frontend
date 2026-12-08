<template>
  <section v-if="filteredSuggestions.length" class="ai-suggestions" aria-label="Suggested prompts">
    <span class="ai-suggestions__label">Suggested questions</span>
    <div class="ai-suggestions__grid">
      <button
        v-for="(item, idx) in filteredSuggestions"
        :key="`${item.module}-${idx}`"
        type="button"
        class="ai-suggestion-chip"
        :disabled="disabled"
        @click="$emit('select', item.prompt)"
      >
        <span class="ai-suggestion-chip__module">{{ item.module }}</span>
        <strong>{{ item.label }}</strong>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { hasHrPermission, loadHrSettings } from '../../utils/hrStorage'

const props = defineProps({
  suggestions: { type: Array, default: () => [] },
  userContext: { type: Object, default: null },
  disabled: { type: Boolean, default: false }
})

defineEmits(['select'])

function getLocalUser() {
  try {
    return JSON.parse(window.localStorage.getItem('lms_user') || 'null')
  } catch {
    return null
  }
}

const filteredSuggestions = computed(() => {
  const localUser = getLocalUser()
  const isAdmin =
    props.userContext?.role_name === 'Admin' ||
    props.userContext?.role_name === 'System Administrator' ||
    localUser?.role_name === 'Admin' ||
    localUser?.role_name === 'System Administrator'

  const accessible = props.userContext?.accessible_modules
  const hasFinance = Array.isArray(accessible)
    ? accessible.includes('finance')
    : isAdmin || localUser?.has_finance_access === 1 || localUser?.has_finance_access === true
  const hasTreasury = Array.isArray(accessible)
    ? accessible.includes('treasury')
    : isAdmin || localUser?.has_treasury_access === 1 || localUser?.has_treasury_access === true
  const hasHrAll = Array.isArray(accessible)
    ? accessible.includes('hr')
    : isAdmin || hasHrPermission('view_hr_module', localUser)
  const hasHrSelf = Array.isArray(accessible)
    ? accessible.includes('hr') || accessible.includes('hr_self_service')
    : hasHrAll || (loadHrSettings().self_access_enabled && !!localUser?.id)

  return (props.suggestions || []).filter((item) => {
    if (!item || !item.prompt) return false
    if (item.module === 'finance' && !hasFinance) return false
    if (item.module === 'treasury' && !hasTreasury) return false
    if (item.module === 'hr' && !hasHrAll) return false
    if (item.module === 'hr_self_service' && !hasHrSelf) return false
    return true
  })
})
</script>

<style scoped>
.ai-suggestions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ai-suggestions__label {
  color: var(--muted, #65738a);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

.ai-suggestions__grid {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
}

.ai-suggestion-chip {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 11px;
  text-align: left;
  transition: border-color 0.15s, background 0.15s, transform 0.1s;
}

.ai-suggestion-chip:hover:not(:disabled) {
  background: var(--primary-soft, #e8f0ff);
  border-color: var(--primary, #2563eb);
  transform: translateY(-1px);
}

.ai-suggestion-chip:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.ai-suggestion-chip__module {
  color: var(--primary, #2563eb);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.ai-suggestion-chip strong {
  color: var(--text, #172033);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
}
</style>

<template>
  <article class="ai-kpi-card" :class="`ai-kpi-card--${tone}`">
    <span class="ai-kpi-card__title">{{ title }}</span>
    <strong class="ai-kpi-card__value">{{ formattedValue }}</strong>
    <small v-if="subtitle" class="ai-kpi-card__subtitle">{{ subtitle }}</small>
  </article>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  value: { type: [Number, String], required: true },
  currency: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  tone: { type: String, default: 'blue' }
})

const formattedValue = computed(() => {
  const num = Number(props.value)
  if (!Number.isNaN(num) && typeof props.value !== 'boolean' && props.value !== '') {
    const formatted = num.toLocaleString(undefined, {
      maximumFractionDigits: 2
    })
    return props.currency ? `${props.currency} ${formatted}` : formatted
  }
  return props.currency ? `${props.currency} ${props.value}` : String(props.value ?? '')
})
</script>

<style scoped>
.ai-kpi-card {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-left: 3px solid var(--primary, #2563eb);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
}

.ai-kpi-card--green {
  border-left-color: #16a34a;
}

.ai-kpi-card--amber {
  border-left-color: #d97706;
}

.ai-kpi-card--violet {
  border-left-color: #7c3aed;
}

.ai-kpi-card--red {
  border-left-color: #dc2626;
}

.ai-kpi-card__title {
  color: var(--muted, #65738a);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.ai-kpi-card__value {
  color: var(--heading, #0f172a);
  font-size: 16px;
  font-weight: 800;
  line-height: 1.25;
}

.ai-kpi-card__subtitle {
  color: var(--muted, #65738a);
  font-size: 11px;
}
</style>

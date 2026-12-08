<template>
  <section class="ai-chart-card">
    <header class="ai-chart-header">
      <strong>{{ title }}</strong>
      <span v-if="currency" class="ai-chart-badge">{{ currency }}</span>
    </header>

    <div v-if="chartType === 'donut'" class="ai-donut-layout">
      <svg class="ai-donut-svg" viewBox="0 0 120 120" role="img" :aria-label="title">
        <circle cx="60" cy="60" r="44" fill="none" stroke="#eef2f7" stroke-width="16" />
        <circle
          v-for="(seg, idx) in donutSegments"
          :key="idx"
          cx="60"
          cy="60"
          r="44"
          fill="none"
          :stroke="seg.color"
          stroke-width="16"
          :stroke-dasharray="`${seg.dash} ${circumference}`"
          :stroke-dashoffset="seg.offset"
          transform="rotate(-90 60 60)"
        />
      </svg>
      <ul class="ai-chart-legend">
        <li v-for="(item, idx) in normalizedData" :key="item.label">
          <span class="ai-legend-dot" :style="{ backgroundColor: colorAt(idx) }"></span>
          <span class="ai-legend-label">{{ item.label }}</span>
          <strong>{{ item.display || item.value.toLocaleString() }}</strong>
        </li>
      </ul>
    </div>

    <div v-else class="ai-bar-list">
      <div v-for="(item, idx) in normalizedData" :key="item.label" class="ai-bar-row">
        <div class="ai-bar-meta">
          <span class="ai-bar-label">{{ item.label }}</span>
          <strong class="ai-bar-val">{{ item.display || item.value.toLocaleString() }}</strong>
        </div>
        <div class="ai-bar-track">
          <div
            class="ai-bar-fill"
            :style="{ width: `${item.percent}%`, backgroundColor: colorAt(idx) }"
          ></div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const PALETTE = ['#2563eb', '#0f766e', '#7c3aed', '#d97706', '#0284c7', '#dc2626', '#475569']

const props = defineProps({
  title: { type: String, required: true },
  chartType: { type: String, default: 'bar' },
  currency: { type: String, default: '' },
  data: { type: Array, default: () => [] }
})

function colorAt(idx) {
  return PALETTE[idx % PALETTE.length]
}

const normalizedData = computed(() => {
  const valid = (props.data || []).filter((d) => d && d.label !== undefined)
  const maxVal = Math.max(1, ...valid.map((d) => Math.max(0, Number(d.value) || 0)))
  return valid.map((d) => {
    const val = Math.max(0, Number(d.value) || 0)
    return {
      label: String(d.label),
      value: val,
      display: d.display ? String(d.display) : '',
      percent: Math.max(val > 0 ? 6 : 0, Math.round((val / maxVal) * 100))
    }
  })
})

const circumference = 2 * Math.PI * 44

const donutSegments = computed(() => {
  const total = normalizedData.value.reduce((acc, item) => acc + item.value, 0)
  if (total <= 0) return []
  let consumed = 0
  return normalizedData.value.map((item, idx) => {
    const dash = (item.value / total) * circumference
    const seg = {
      color: colorAt(idx),
      dash: dash.toFixed(2),
      offset: (-consumed).toFixed(2)
    }
    consumed += dash
    return seg
  })
})
</script>

<style scoped>
.ai-chart-card {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  padding: 12px;
}

.ai-chart-header {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.ai-chart-header strong {
  color: var(--heading, #0f172a);
  font-size: 12px;
  font-weight: 700;
}

.ai-chart-badge {
  background: var(--primary-soft, #e8f0ff);
  border-radius: 4px;
  color: var(--primary, #2563eb);
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
}

.ai-bar-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ai-bar-meta {
  display: flex;
  font-size: 12px;
  justify-content: space-between;
  margin-bottom: 3px;
  gap: 8px;
}

.ai-bar-label {
  color: var(--text, #172033);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ai-bar-val {
  color: var(--heading, #0f172a);
  font-size: 11px;
  flex-shrink: 0;
}

.ai-bar-track {
  background: var(--surface-soft, #f7f9fc);
  border-radius: 999px;
  height: 7px;
  overflow: hidden;
}

.ai-bar-fill {
  border-radius: 999px;
  height: 100%;
  transition: width 0.3s ease;
}

.ai-donut-layout {
  align-items: center;
  display: flex;
  gap: 14px;
}

.ai-donut-svg {
  flex-shrink: 0;
  height: 88px;
  width: 88px;
}

.ai-chart-legend {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.ai-chart-legend li {
  align-items: center;
  display: flex;
  font-size: 12px;
  gap: 6px;
}

.ai-legend-dot {
  border-radius: 50%;
  flex-shrink: 0;
  height: 8px;
  width: 8px;
}

.ai-legend-label {
  color: var(--text, #172033);
  flex: 1;
}
</style>

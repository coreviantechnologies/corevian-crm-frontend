<template>
  <div v-if="hasValidComponents" class="ai-components-stack">
    <div v-if="kpiComponents.length" class="ai-kpi-grid">
      <AIKpiCard
        v-for="(kpi, idx) in kpiComponents"
        :key="`kpi-${idx}`"
        :title="kpi.title"
        :value="kpi.value"
        :currency="kpi.currency || ''"
        :subtitle="kpi.subtitle || ''"
        :tone="kpi.tone || 'blue'"
      />
    </div>

    <template v-for="(comp, idx) in nonKpiComponents" :key="`comp-${idx}`">
      <AIChart
        v-if="comp.type === 'chart'"
        :title="comp.title"
        :chart-type="comp.chart_type || 'bar'"
        :currency="comp.currency || ''"
        :data="comp.data"
      />

      <AIDataTable
        v-else-if="comp.type === 'table'"
        :title="comp.title"
        :columns="comp.columns"
        :rows="comp.rows"
      />

      <section v-else-if="comp.type === 'list'" class="ai-list-card">
        <header class="ai-list-header">
          <strong>{{ comp.title }}</strong>
        </header>
        <ul class="ai-list-items">
          <li v-for="(item, itemIdx) in comp.items" :key="itemIdx">
            <div>
              <RouterLink v-if="isSafeLink(item.to)" :to="item.to" class="ai-record-link">
                {{ item.label }}
              </RouterLink>
              <span v-else>{{ item.label }}</span>
              <small v-if="item.meta">{{ item.meta }}</small>
            </div>
            <strong v-if="item.value">{{ item.value }}</strong>
          </li>
        </ul>
      </section>

      <section v-else-if="comp.type === 'links'" class="ai-links-card">
        <span class="ai-links-title">{{ comp.title }}</span>
        <div class="ai-links-row">
          <RouterLink
            v-for="(lnk, lnkIdx) in comp.links"
            :key="lnkIdx"
            :to="lnk.to"
            class="ai-link-chip"
          >
            <strong>{{ lnk.label }}</strong>
            <small v-if="lnk.subtitle">{{ lnk.subtitle }}</small>
          </RouterLink>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AIKpiCard from './AIKpiCard.vue'
import AIChart from './AIChart.vue'
import AIDataTable from './AIDataTable.vue'

const props = defineProps({
  components: { type: Array, default: () => [] }
})

function isSafeLink(to) {
  return typeof to === 'string' && to.startsWith('/') && !to.startsWith('//')
}

function isValidComponent(comp) {
  if (!comp || typeof comp !== 'object') return false
  switch (comp.type) {
    case 'kpi':
      return typeof comp.title === 'string' && comp.title.trim().length > 0 && comp.value !== undefined && comp.value !== null
    case 'chart':
      return typeof comp.title === 'string' && Array.isArray(comp.data) && comp.data.length > 0
    case 'table':
      return (
        Array.isArray(comp.columns) &&
        comp.columns.length > 0 &&
        comp.columns.every((c) => c && typeof c.key === 'string' && typeof c.label === 'string') &&
        Array.isArray(comp.rows)
      )
    case 'list':
      return Array.isArray(comp.items) && comp.items.length > 0
    case 'links':
      return (
        Array.isArray(comp.links) &&
        comp.links.some((l) => l && typeof l.label === 'string' && isSafeLink(l.to))
      )
    default:
      return false
  }
}

const validComponents = computed(() =>
  (props.components || []).filter(isValidComponent).map((comp) => {
    if (comp.type === 'links') {
      return {
        ...comp,
        links: comp.links.filter((l) => l && typeof l.label === 'string' && isSafeLink(l.to))
      }
    }
    return comp
  })
)

const kpiComponents = computed(() => validComponents.value.filter((c) => c.type === 'kpi'))
const nonKpiComponents = computed(() => validComponents.value.filter((c) => c.type !== 'kpi'))
const hasValidComponents = computed(() => validComponents.value.length > 0)
</script>

<style scoped>
.ai-components-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 10px;
}

.ai-kpi-grid {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
}

.ai-list-card,
.ai-links-card {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  padding: 10px 12px;
}

.ai-list-header strong,
.ai-links-title {
  color: var(--heading, #0f172a);
  display: block;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 8px;
}

.ai-list-items {
  display: flex;
  flex-direction: column;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.ai-list-items li {
  align-items: center;
  border-bottom: 1px solid #eef2f7;
  display: flex;
  font-size: 12px;
  justify-content: space-between;
  padding-bottom: 5px;
}

.ai-list-items li:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.ai-list-items small {
  color: var(--muted, #65738a);
  display: block;
  font-size: 11px;
}

.ai-record-link {
  color: var(--primary, #2563eb);
  font-weight: 600;
}

.ai-links-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ai-link-chip {
  background: var(--surface-soft, #f7f9fc);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 6px;
  color: var(--text, #172033);
  display: flex;
  flex-direction: column;
  font-size: 12px;
  padding: 6px 10px;
  text-decoration: none;
  transition: border-color 0.15s, background 0.15s;
}

.ai-link-chip:hover {
  background: var(--primary-soft, #e8f0ff);
  border-color: var(--primary, #2563eb);
}

.ai-link-chip strong {
  color: var(--primary, #2563eb);
  font-size: 12px;
}

.ai-link-chip small {
  color: var(--muted, #65738a);
  font-size: 11px;
}
</style>

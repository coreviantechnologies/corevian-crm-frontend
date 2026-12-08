<template>
  <section class="ai-table-card">
    <header v-if="title" class="ai-table-header">
      <strong>{{ title }}</strong>
      <span class="ai-table-count">{{ rows.length }}</span>
    </header>
    <div class="ai-table-scroll">
      <table class="ai-data-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key">{{ col.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, idx) in rows"
            :key="idx"
            :class="{ 'is-clickable': isSafeInternalLink(row._link) }"
            @click="openRow(row)"
          >
            <td v-for="col in columns" :key="col.key">
              {{ row[col.key] ?? '-' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

defineProps({
  title: { type: String, default: '' },
  columns: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] }
})

function isSafeInternalLink(link) {
  return typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')
}

function openRow(row) {
  if (isSafeInternalLink(row?._link)) {
    router.push(row._link)
  }
}
</script>

<style scoped>
.ai-table-card {
  background: var(--surface, #ffffff);
  border: 1px solid var(--line, #dce3ee);
  border-radius: 8px;
  overflow: hidden;
}

.ai-table-header {
  align-items: center;
  background: var(--surface-soft, #f7f9fc);
  border-bottom: 1px solid var(--line, #dce3ee);
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
}

.ai-table-header strong {
  color: var(--heading, #0f172a);
  font-size: 12px;
  font-weight: 700;
}

.ai-table-count {
  background: var(--primary-soft, #e8f0ff);
  border-radius: 999px;
  color: var(--primary, #2563eb);
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
}

.ai-table-scroll {
  max-height: 240px;
  overflow: auto;
}

.ai-data-table {
  border-collapse: collapse;
  font-size: 12px;
  width: 100%;
}

.ai-data-table th {
  background: var(--surface-soft, #f7f9fc);
  border-bottom: 1px solid var(--line, #dce3ee);
  color: var(--muted, #65738a);
  font-size: 11px;
  font-weight: 700;
  padding: 7px 10px;
  position: sticky;
  text-align: left;
  top: 0;
  white-space: nowrap;
}

.ai-data-table td {
  border-bottom: 1px solid #eef2f7;
  color: var(--text, #172033);
  padding: 7px 10px;
}

.ai-data-table tr:last-child td {
  border-bottom: 0;
}

.ai-data-table tr.is-clickable {
  cursor: pointer;
}

.ai-data-table tr.is-clickable:hover td {
  background: var(--primary-soft, #e8f0ff);
}
</style>

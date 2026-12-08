import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

import AIChatLauncher from '../src/components/ai/AIChatLauncher.vue'
import AIChat from '../src/components/ai/AIChat.vue'
import AIResponseRenderer from '../src/components/ai/AIResponseRenderer.vue'
import AISuggestions from '../src/components/ai/AISuggestions.vue'
import AIMessage from '../src/components/ai/AIMessage.vue'
import { useAIChat } from '../src/composables/useAIChat'

vi.mock('../src/api/ai', () => ({
  fetchAIContext: vi.fn(),
  listAIConversations: vi.fn(),
  createAIConversation: vi.fn(),
  getAIConversation: vi.fn(),
  deleteAIConversation: vi.fn(),
  sendAIChatMessage: vi.fn(),
  submitAIFeedback: vi.fn()
}))

import * as aiApi from '../src/api/ai'

function makeTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/customers/:id', component: { template: '<div />' } },
      { path: '/finance/invoices/:id', component: { template: '<div />' } }
    ]
  })
}

describe('Corevian AI Frontend Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    window.localStorage.setItem(
      'lms_user',
      JSON.stringify({
        id: 1,
        full_name: 'Admin User',
        role_name: 'Admin',
        has_finance_access: 1,
        has_treasury_access: 1,
        has_hr_access: 1
      })
    )
  })

  it('hides launcher when AI_ENABLED is false and shows it when enabled', async () => {
    const router = makeTestRouter()
    aiApi.fetchAIContext.mockResolvedValueOnce({ ai_enabled: false, user: null, suggestions: [] })

    const hiddenWrapper = mount(AIChatLauncher, { global: { plugins: [router] } })
    await flushPromises()
    expect(hiddenWrapper.find('.ai-launcher-fab').exists()).toBe(false)

    aiApi.fetchAIContext.mockResolvedValueOnce({
      ai_enabled: true,
      read_only: true,
      user: { role_name: 'Admin', accessible_modules: ['sales', 'projects', 'finance'] },
      suggestions: [{ module: 'sales', label: 'Pipeline', prompt: 'Show pipeline' }]
    })
    aiApi.listAIConversations.mockResolvedValueOnce({ conversations: [] })

    const visibleWrapper = mount(AIChatLauncher, { global: { plugins: [router] } })
    await flushPromises()
    const fab = visibleWrapper.find('.ai-launcher-fab')
    expect(fab.exists()).toBe(true)

    // Open and close chat
    await fab.trigger('click')
    expect(visibleWrapper.find('.ai-drawer').exists()).toBe(true)
    await visibleWrapper.find('button[aria-label="Close Corevian AI"]').trigger('click')
    expect(visibleWrapper.find('.ai-drawer').exists()).toBe(false)
  })

  it('sends messages, renders loading state, assistant response, and supports retry on error', async () => {
    const router = makeTestRouter()
    aiApi.fetchAIContext.mockResolvedValue({
      ai_enabled: true,
      read_only: true,
      user: { role_name: 'Admin', accessible_modules: ['sales'] },
      suggestions: []
    })
    aiApi.listAIConversations.mockResolvedValue({ conversations: [] })

    let rejectFirst
    aiApi.sendAIChatMessage.mockImplementationOnce(
      () => new Promise((_, reject) => { rejectFirst = reject })
    )

    const chat = useAIChat()
    await chat.loadContext()
    chat.openChat()

    const wrapper = mount(AIChat, { props: { chat }, global: { plugins: [router] } })
    const textarea = wrapper.find('textarea')
    await textarea.setValue('Show sales pipeline')
    await wrapper.find('form').trigger('submit')

    // Loading/typing state while awaiting Bedrock
    await flushPromises()
    expect(wrapper.find('.ai-typing-indicator').exists()).toBe(true)

    // Simulate Bedrock unavailable error
    rejectFirst(new Error('AI service credentials are not configured in this environment.'))
    await flushPromises()

    expect(wrapper.find('.ai-error-banner').exists()).toBe(true)
    expect(wrapper.find('.ai-error-banner').text()).toContain('AI Service Unavailable')
    expect(wrapper.find('.ai-retry-btn').exists()).toBe(true)

    // Retry succeeds
    aiApi.sendAIChatMessage.mockResolvedValueOnce({
      success: true,
      conversation_id: 'conv_abc',
      message_id: 'msg_1',
      response: {
        text: 'Pipeline is **INR 750,000**.',
        components: [{ type: 'kpi', title: 'Total Pipeline', value: 750000, currency: 'INR' }]
      },
      sources: [{ module: 'sales', description: 'Opportunities', record_count: 2 }],
      metadata: { data_source: 'live_crm' }
    })

    await wrapper.find('.ai-retry-btn').trigger('click')
    await flushPromises()

    expect(wrapper.find('.ai-error-banner').exists()).toBe(false)
    expect(wrapper.text()).toContain('Pipeline is INR 750,000.')
    expect(wrapper.find('.ai-kpi-card').exists()).toBe(true)
  })

  it('loads and deletes conversation history', async () => {
    aiApi.fetchAIContext.mockResolvedValue({
      ai_enabled: true,
      user: { role_name: 'Admin', accessible_modules: ['sales'] },
      suggestions: []
    })
    aiApi.listAIConversations.mockResolvedValue({
      conversations: [{ conversation_id: 'conv_1', title: 'Pipeline Check', updated_at: '2026-12-08T10:00:00Z' }]
    })
    aiApi.getAIConversation.mockResolvedValue({
      conversation: { conversation_id: 'conv_1' },
      messages: [
        { message_id: 'm1', role: 'user', content: 'Hello', components: [] },
        { message_id: 'm2', role: 'assistant', content: 'Hi there', components: [] }
      ]
    })
    aiApi.deleteAIConversation.mockResolvedValue({ success: true })

    const chat = useAIChat()
    await chat.loadContext()
    expect(chat.conversations.value).toHaveLength(1)

    await chat.selectConversation('conv_1')
    expect(chat.activeConversationId.value).toBe('conv_1')
    expect(chat.messages.value).toHaveLength(2)

    await chat.removeConversation('conv_1')
    expect(chat.conversations.value).toHaveLength(0)
    expect(chat.messages.value).toHaveLength(0)
  })

  it('renders valid rich components and rejects invalid/unsafe component types', () => {
    const router = makeTestRouter()
    const wrapper = mount(AIResponseRenderer, {
      props: {
        components: [
          { type: 'kpi', title: 'Active Projects', value: 4, tone: 'blue' },
          {
            type: 'table',
            title: 'Customers',
            columns: [{ key: 'name', label: 'Name' }],
            rows: [{ name: 'Acme', _link: '/customers/1' }]
          },
          {
            type: 'chart',
            chart_type: 'bar',
            title: 'Stages',
            data: [{ label: 'Discussion', value: 100 }]
          },
          { type: 'html', content: '<script>alert(1)</script>' },
          { type: 'links', title: 'Bad Link', links: [{ label: 'XSS', to: 'javascript:alert(1)' }] }
        ]
      },
      global: { plugins: [router] }
    })

    expect(wrapper.findAll('.ai-kpi-card')).toHaveLength(1)
    expect(wrapper.findAll('.ai-table-card')).toHaveLength(1)
    expect(wrapper.findAll('.ai-chart-card')).toHaveLength(1)
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.findAll('.ai-links-card')).toHaveLength(0)
  })

  it('escapes HTML/script content in assistant messages without v-html', () => {
    const router = makeTestRouter()
    const wrapper = mount(AIMessage, {
      props: {
        message: {
          message_id: 'm_xss',
          role: 'assistant',
          content: '<img src=x onerror=alert(1)> **Safe Bold**',
          components: [],
          sources: []
        }
      },
      global: { plugins: [router] }
    })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>')
    expect(wrapper.find('strong').text()).toBe('Safe Bold')
  })

  it('filters suggested prompts strictly by user permissions', () => {
    window.localStorage.setItem(
      'lms_user',
      JSON.stringify({
        id: 2,
        full_name: 'Sales Rep',
        role_name: 'Sales',
        has_finance_access: 0,
        has_treasury_access: 0,
        has_hr_access: 0
      })
    )
    const wrapper = mount(AISuggestions, {
      props: {
        userContext: { role_name: 'Sales', accessible_modules: ['sales', 'projects'] },
        suggestions: [
          { module: 'sales', label: 'Pipeline', prompt: 'Show pipeline' },
          { module: 'finance', label: 'Overdue Invoices', prompt: 'Show overdue' },
          { module: 'treasury', label: 'Treasury', prompt: 'Show treasury' },
          { module: 'hr', label: 'Org Payroll', prompt: 'Show payroll' }
        ]
      }
    })

    const chips = wrapper.findAll('.ai-suggestion-chip')
    expect(chips).toHaveLength(1)
    expect(chips[0].text()).toContain('Pipeline')
  })
})

<script setup lang="ts">
import { CheckCircle2, RotateCcw, Save, ShieldCheck } from '@lucide/vue'
import { computed, reactive, watchEffect } from 'vue'
import { useIfStore } from '../stores/useIfStore'

const store = useIfStore()
const persona = computed(() => store.currentPersona)

const draft = reactive({
  summary: '',
  decisionPatternsText: '',
})

watchEffect(() => {
  if (!persona.value) return
  draft.summary = persona.value.summary
  draft.decisionPatternsText = persona.value.decisionPatterns.join('\n')
})

const confirm = () => {
  if (!persona.value) return
  store.updatePersona({
    summary: draft.summary,
    decisionPatterns: draft.decisionPatternsText
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean),
    dimensions: persona.value.dimensions,
  })
}

const regenerate = () => {
  store.generatePersona()
}
</script>

<template>
  <section v-if="persona" class="page-stack">
    <header class="page-header">
      <div>
        <p class="eyebrow">人生档案</p>
        <h1>当前可用、可校准、带来源和置信度。</h1>
      </div>
      <div class="button-row">
        <button class="secondary-button" type="button" @click="regenerate">
          <RotateCcw :size="17" />
          <span>重新生成</span>
        </button>
        <button class="primary-button" type="button" @click="confirm">
          <Save :size="17" />
          <span>确认档案</span>
        </button>
      </div>
    </header>

    <div class="two-column persona-grid">
      <section class="surface">
        <div class="section-title">
          <h2>当前阶段人设</h2>
          <span class="status-pill" :class="{ ok: persona.confirmedByUser }">
            <CheckCircle2 :size="15" />
            {{ persona.confirmedByUser ? '已确认' : '待校准' }}
          </span>
        </div>
        <textarea v-model="draft.summary" class="large-editor" rows="8" />
        <p class="muted">这里可以直接修改。系统推断不会覆盖你对自己的校准。</p>
      </section>

      <section class="surface">
        <div class="section-title">
          <h2>稳定倾向</h2>
          <span class="confidence">总体 {{ Math.round(persona.confidence * 100) }}%</span>
        </div>
        <div class="dimension-list">
          <article v-for="dimension in persona.dimensions" :key="dimension.label">
            <div>
              <strong>{{ dimension.label }}</strong>
              <small>{{ dimension.evidence }}</small>
            </div>
            <input v-model.number="dimension.value" type="range" min="0.2" max="0.95" step="0.01" />
            <span>{{ Math.round(dimension.value * 100) }}</span>
          </article>
        </div>
      </section>

      <section class="surface">
        <div class="section-title">
          <h2>人生时间线</h2>
          <ShieldCheck :size="18" />
        </div>
        <ol class="timeline-text">
          <li v-for="item in persona.timeline" :key="item">{{ item }}</li>
        </ol>
      </section>

      <section class="surface">
        <h2>核心决策模式</h2>
        <textarea v-model="draft.decisionPatternsText" class="large-editor" rows="8" />
      </section>

      <section class="surface wide-panel">
        <h2>关键人生事件</h2>
        <div class="event-table">
          <article v-for="event in persona.keyEvents" :key="event.id">
            <strong>{{ event.title }}</strong>
            <p><b>事实</b>{{ event.fact }}</p>
            <p><b>你的解释</b>{{ event.userInterpretation }}</p>
            <p><b>系统推断</b>{{ event.systemInference }}</p>
          </article>
        </div>
      </section>
    </div>
  </section>
</template>

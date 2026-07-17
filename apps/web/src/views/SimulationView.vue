<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { PauseCircle, RefreshCcw, Route, Share2 } from '@lucide/vue'
import WorldCard from '../components/WorldCard.vue'
import { useIfStore } from '../stores/useIfStore'

const route = useRoute()
const store = useIfStore()

const simulationId = computed(() => String(route.params.id))
const job = computed(() => store.findSimulation(simulationId.value))
const decision = computed(() => (job.value ? store.findDecision(job.value.decisionId) : null))

onMounted(() => {
  if (job.value && !['completed', 'cancelled', 'failed'].includes(job.value.status)) {
    store.runSimulation(job.value.id)
  }
})

const cancel = () => {
  if (job.value) store.cancelSimulation(job.value.id)
}

const rerun = () => {
  if (job.value) store.runSimulation(job.value.id)
}

const shareText = computed(() =>
  decision.value ? `我在「如果」里，看见了「${decision.value.title}」之后的另一种人生。` : '我在「如果」里，看见了另一个选择后的自己。',
)
</script>

<template>
  <section v-if="job && decision" class="page-stack">
    <header class="page-header">
      <div>
        <p class="eyebrow">世界线生成中</p>
        <h1>{{ job.status === 'completed' ? '这个如果，开启了三种人生。' : '正在展开不同选择之后的人生。' }}</h1>
        <p>{{ decision.rawQuestion }}</p>
      </div>
      <div class="button-row">
        <button v-if="job.status !== 'completed' && job.status !== 'cancelled'" class="secondary-button" type="button" @click="cancel">
          <PauseCircle :size="17" />
          <span>取消</span>
        </button>
        <button v-if="job.status === 'cancelled'" class="secondary-button" type="button" @click="rerun">
          <RefreshCcw :size="17" />
          <span>继续生成</span>
        </button>
      </div>
    </header>

    <section class="surface progress-surface">
      <div class="progress-head">
        <div>
          <strong>{{ job.progress }}%</strong>
          <span>{{ job.events.at(-1)?.message ?? '等待开始...' }}</span>
        </div>
        <span class="status-pill">{{ job.status }}</span>
      </div>
      <div class="progress-track" aria-hidden="true">
        <i :style="{ width: `${job.progress}%` }" />
      </div>
      <div class="progress-events">
        <span v-for="event in job.events" :key="event.id">{{ event.message }}</span>
      </div>
    </section>

    <section v-if="job.worlds.length" class="world-grid">
      <WorldCard v-for="world in job.worlds" :key="world.id" :world="world" />
    </section>

    <section v-if="job.worlds.length" class="surface compare-panel">
      <div class="section-title">
        <h2><Route :size="18" />世界线对照</h2>
        <span class="muted">只展示差异，不排序。</span>
      </div>
      <div class="compare-grid">
        <article v-for="world in job.worlds" :key="world.id">
          <strong>{{ world.name }}</strong>
          <p>{{ world.selfPortrait }}</p>
        </article>
      </div>
      <div class="share-line">
        <Share2 :size="17" />
        <span>{{ shareText }}</span>
      </div>
    </section>
  </section>

  <section v-else class="empty-state">
    <h1>没有找到这次如果</h1>
    <RouterLink class="primary-button" to="/decisions/new">创建一个新的如果</RouterLink>
  </section>
</template>

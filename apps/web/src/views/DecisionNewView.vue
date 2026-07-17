<script setup lang="ts">
import { ArrowRight, History, Lightbulb, Sparkles } from '@lucide/vue'
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useIfStore } from '../stores/useIfStore'

const router = useRouter()
const store = useIfStore()

const form = reactive({
  rawQuestion: '我要不要继续留在现在的工作？',
  contextNotes: '',
})

const examples = [
  '我要不要辞职去另一座城市？',
  '我要不要考研？',
  '我要不要接受这份 Offer？',
  '我要不要继续这段关系？',
  '我要不要开始转行？',
]

const submit = () => {
  if (!form.rawQuestion.trim()) return
  const simulationId = store.createDecision(form)
  if (simulationId) router.push(`/simulations/${simulationId}`)
}
</script>

<template>
  <section class="page-stack">
    <header class="page-header hero-tool">
      <div>
        <p class="eyebrow">说出你的如果</p>
        <h1>留下，还是离开？坚持，还是重新开始？</h1>
        <p>输入一个正在困扰你的选择，开启不同选择之后的人生。</p>
      </div>
      <RouterLink class="secondary-button" to="/history">
        <History :size="17" />
        <span>我的如果</span>
      </RouterLink>
    </header>

    <div class="two-column decision-layout">
      <section class="surface decision-composer">
        <form class="form-stack" @submit.prevent="submit">
          <label>
            <span><Sparkles :size="16" />正在面对的选择</span>
            <textarea v-model="form.rawQuestion" rows="5" placeholder="说出你现在正在面对的选择。" />
          </label>
          <label>
            <span><Lightbulb :size="16" />补充一点现实背景</span>
            <textarea
              v-model="form.contextNotes"
              rows="5"
              placeholder="例如：时间压力、钱、关系、责任、你最舍不得或最害怕的东西。"
            />
          </label>

          <button class="primary-button large-action" type="submit">
            <span>开启我的如果</span>
            <ArrowRight :size="19" />
          </button>
        </form>
      </section>

      <aside class="surface">
        <h2>这不是选择结论</h2>
        <p class="muted">
          「如果」只展示在某些背景和假设下，不同选择可能把你带向哪些人生结果。它不会替你选择，也不会给世界线排序。
        </p>

        <div class="example-list">
          <button v-for="example in examples" :key="example" type="button" @click="form.rawQuestion = example">
            {{ example }}
          </button>
        </div>

        <div v-if="store.currentPersona" class="persona-brief">
          <p class="eyebrow">已引用的人生档案</p>
          <p>{{ store.currentPersona.summary }}</p>
        </div>
      </aside>
    </div>
  </section>
</template>

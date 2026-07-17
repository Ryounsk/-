<script setup lang="ts">
import { ArrowRight, Check, CircleDot, Save } from '@lucide/vue'
import { computed, reactive, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { useIfStore } from '../stores/useIfStore'

const router = useRouter()
const store = useIfStore()
const activeStageId = ref('')

const basic = reactive({
  birthYear: new Date().getFullYear() - 24,
  currentIdentity: '',
  currentStatus: '',
  currentGoals: '',
  resources: '',
  constraints: '',
})

watchEffect(() => {
  const user = store.currentUser
  if (!user) return
  basic.birthYear = user.birthYear
  basic.currentIdentity = user.currentIdentity
  basic.currentStatus = user.currentStatus
  basic.currentGoals = user.currentGoals
  basic.resources = user.resources
  basic.constraints = user.constraints
  if (!activeStageId.value && store.userStages.length) activeStageId.value = store.userStages[0].id
})

const activeStage = computed(() => store.userStages.find((stage) => stage.id === activeStageId.value) ?? store.userStages[0])
const requiredStages = computed(() => store.userStages.filter((stage) => stage.required))
const canGenerate = computed(() => requiredStages.value.every((stage) => stage.answer.completed))

const saveBasic = () => {
  store.saveBasicProfile(basic)
}

const saveStage = () => {
  if (!activeStage.value) return
  store.saveStageAnswer(activeStage.value.id, activeStage.value.answer)
}

const complete = () => {
  saveBasic()
  saveStage()
  const persona = store.generatePersona()
  if (persona) router.push('/profile')
}
</script>

<template>
  <section class="page-stack">
    <header class="page-header">
      <div>
        <p class="eyebrow">完善人生档案</p>
        <h1>用最小问卷，建立当前可用的人生模型。</h1>
      </div>
      <button class="primary-button" :disabled="!canGenerate" type="button" @click="complete">
        <span>生成人生档案</span>
        <ArrowRight :size="18" />
      </button>
    </header>

    <div class="two-column">
      <section class="surface">
        <div class="section-title">
          <h2>当前状态</h2>
          <button class="icon-button" type="button" title="保存当前状态" @click="saveBasic">
            <Save :size="18" />
          </button>
        </div>

        <div class="form-grid">
          <label>
            <span>出生年份</span>
            <input v-model.number="basic.birthYear" type="number" min="1940" max="2026" @change="saveBasic" />
          </label>
          <label>
            <span>当前身份</span>
            <input v-model="basic.currentIdentity" placeholder="例如：准备转行的运营、刚毕业的开发者" />
          </label>
          <label class="wide">
            <span>当前状态</span>
            <textarea v-model="basic.currentStatus" rows="3" placeholder="你此刻的工作、关系、生活节奏或压力状态。" />
          </label>
          <label class="wide">
            <span>当前目标</span>
            <textarea v-model="basic.currentGoals" rows="3" placeholder="未来 6-12 个月你最在意的事情。" />
          </label>
          <label>
            <span>已有资源</span>
            <textarea v-model="basic.resources" rows="3" placeholder="时间、技能、存款、支持你的人。" />
          </label>
          <label>
            <span>现实约束</span>
            <textarea v-model="basic.constraints" rows="3" placeholder="债务、照护责任、健康、毕业要求等。" />
          </label>
        </div>
      </section>

      <section class="surface stage-panel">
        <div class="stage-tabs" aria-label="人生阶段">
          <button
            v-for="stage in store.userStages"
            :key="stage.id"
            :class="{ active: stage.id === activeStageId }"
            type="button"
            @click="activeStageId = stage.id"
          >
            <Check v-if="stage.answer.completed" :size="15" />
            <CircleDot v-else :size="15" />
            <span>{{ stage.displayName }}</span>
            <small v-if="stage.required">必填</small>
          </button>
        </div>

        <div v-if="activeStage" class="stage-form">
          <div>
            <p class="eyebrow">{{ activeStage.ageRange }}</p>
            <h2>{{ activeStage.displayName }}</h2>
            <p class="muted">{{ activeStage.educationHint }}</p>
          </div>

          <label>
            <span>那个阶段的你是什么样的人？</span>
            <textarea v-model="activeStage.answer.self" rows="4" placeholder="写几个关键词也可以。" />
          </label>
          <label>
            <span>那个阶段最影响你的一件事是什么？</span>
            <textarea v-model="activeStage.answer.eventFact" rows="4" placeholder="尽量写发生了什么，不需要解释得很完整。" />
          </label>
          <label>
            <span>那件事现在还如何影响你？</span>
            <textarea v-model="activeStage.answer.lastingImpact" rows="4" placeholder="这是你的理解，不会被当作客观事实。" />
          </label>

          <div class="choice-block">
            <span>{{ activeStage.specialQuestion }}</span>
            <div class="chip-row">
              <button
                v-for="option in activeStage.options"
                :key="option"
                :class="{ active: activeStage.answer.specialAnswer === option }"
                type="button"
                @click="activeStage.answer.specialAnswer = option"
              >
                {{ option }}
              </button>
            </div>
          </div>

          <label>
            <span>可选补充</span>
            <textarea v-model="activeStage.answer.optionalNotes" rows="3" placeholder="任何你觉得对现在仍有影响的细节。" />
          </label>

          <button class="secondary-button" type="button" @click="saveStage">
            <Save :size="17" />
            <span>保存这个阶段</span>
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

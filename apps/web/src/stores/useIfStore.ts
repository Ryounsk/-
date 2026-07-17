import { defineStore } from 'pinia'
import type {
  AuditEvent,
  Decision,
  DecisionOption,
  LifeEvent,
  LifeStage,
  ParallelWorld,
  PersonaDimension,
  PersonaSnapshot,
  SimulationJob,
  SimulationStatus,
  StageAnswer,
  StageType,
  TimelineNode,
  UserProfile,
} from '../types/domain'

const STORAGE_KEY = 'if-product-mvp-state-v1'
const runningJobs = new Set<string>()

interface IfState {
  users: UserProfile[]
  currentUserId: string | null
  stages: LifeStage[]
  personaSnapshots: PersonaSnapshot[]
  decisions: Decision[]
  simulations: SimulationJob[]
  auditEvents: AuditEvent[]
}

interface LoginPayload {
  name: string
  email: string
}

interface BasicProfilePayload {
  birthYear: number
  currentIdentity: string
  currentStatus: string
  currentGoals: string
  resources: string
  constraints: string
}

interface DecisionPayload {
  rawQuestion: string
  contextNotes: string
}

const now = () => new Date().toISOString()
const uid = (prefix: string) => `${prefix}_${crypto.randomUUID().replaceAll('-', '').slice(0, 14)}`

const blankAnswer = (): StageAnswer => ({
  self: '',
  eventFact: '',
  lastingImpact: '',
  specialAnswer: '',
  optionalNotes: '',
  completed: false,
})

const stageTemplates: Array<{
  type: StageType
  displayName: string
  ageRange: string
  educationHint: string
  specialQuestion: string
  options: string[]
}> = [
  {
    type: 'childhood',
    displayName: '童年阶段',
    ageRange: '约 6-12 岁',
    educationHint: '常见对应小学时期，也可以填写当时真实生活经历。',
    specialQuestion: '那时的你，主要通过什么获得认可？',
    options: ['学习成绩', '听话懂事', '兴趣特长', '帮助家人', '朋友欢迎', '老师表扬', '很少获得认可', '记不清'],
  },
  {
    type: 'early_adolescence',
    displayName: '少年阶段',
    ageRange: '约 12-15 岁',
    educationHint: '常见对应初中时期，重点记录自我意识和同龄人影响。',
    specialQuestion: '那时的你有多在意别人如何看待你？',
    options: ['很在意父母和老师', '很在意同龄人', '只在意少数重要的人', '表面不在意，实际很在意', '基本不在意', '记不清'],
  },
  {
    type: 'late_adolescence',
    displayName: '青少年阶段',
    ageRange: '约 15-18 岁',
    educationHint: '常见对应高中、职业学习或开始工作时期。',
    specialQuestion: '面对长期压力、竞争或重要考验时，你通常会怎么应对？',
    options: ['提前规划并坚持', '前期拖延，最后集中投入', '焦虑但继续行动', '压力越大越想逃避', '主动寻求帮助', '表面正常，自己消化', '记不清'],
  },
  {
    type: 'youth_exploration',
    displayName: '青年探索阶段',
    ageRange: '约 18-25 岁',
    educationHint: '常见对应大学、职业培训或初入社会。',
    specialQuestion: '你是如何逐渐确定自己的学习、技能或职业方向的？',
    options: ['主动选择', '家庭影响', '分数或现实条件决定', '通过工作或实践发现', '被动进入后逐渐接受', '多次尝试后确定', '目前仍在探索'],
  },
  {
    type: 'social_life',
    displayName: '社会生活阶段',
    ageRange: '通常为 18 岁以后',
    educationHint: '根据真实经历填写，可能与青年探索阶段重叠。',
    specialQuestion: '现阶段的你，更看重成长、收入、稳定还是自由？为什么？',
    options: ['成长', '收入', '稳定', '自由', '家庭', '健康', '关系', '成就感', '社会价值', '时间'],
  },
]

const emptyState = (): IfState => ({
  users: [],
  currentUserId: null,
  stages: [],
  personaSnapshots: [],
  decisions: [],
  simulations: [],
  auditEvents: [],
})

const readState = (): IfState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<IfState>
    return { ...emptyState(), ...parsed }
  } catch {
    return emptyState()
  }
}

const scopeMatches = (entity: { tenantId: string; userId: string }, user: UserProfile | null) =>
  Boolean(user && entity.tenantId === user.tenantId && entity.userId === user.id)

const asRequired = (type: StageType, age: number) => {
  if (type === 'childhood') return true
  if (type === 'youth_exploration') return age >= 18 && age <= 25
  if (type === 'social_life') return age >= 18
  return false
}

const clamp = (value: number, min = 0.2, max = 0.95) => Math.min(max, Math.max(min, value))

const hasAny = (text: string, words: string[]) => words.some((word) => text.includes(word))

const createDimensions = (sourceText: string): PersonaDimension[] => {
  const growth = hasAny(sourceText, ['成长', '探索', '学习', '证明', '项目', '改变', '尝试']) ? 0.82 : 0.62
  const autonomy = hasAny(sourceText, ['自由', '自主', '主动', '选择', '掌控']) ? 0.8 : 0.58
  const stability = hasAny(sourceText, ['稳定', '安全', '收入', '家庭', '健康']) ? 0.76 : 0.54
  const pressure = hasAny(sourceText, ['压力', '焦虑', '考试', '竞争', '失败']) ? 0.68 : 0.48

  return [
    { label: '成长导向', value: growth, confidence: 0.76, evidence: '来自阶段目标、重大事件和当前目标的综合校准。' },
    { label: '自主需求', value: autonomy, confidence: 0.7, evidence: '来自用户对选择、自由和主动性的描述。' },
    { label: '稳定需求', value: stability, confidence: 0.68, evidence: '来自资源、约束和当前最在意事项。' },
    { label: '压力敏感度', value: pressure, confidence: 0.64, evidence: '来自长期压力、竞争和重大事件影响。' },
  ]
}

const inferDecisionPatterns = (dimensions: PersonaDimension[], sourceText: string) => {
  const growth = dimensions.find((item) => item.label === '成长导向')?.value ?? 0.5
  const autonomy = dimensions.find((item) => item.label === '自主需求')?.value ?? 0.5
  const stability = dimensions.find((item) => item.label === '稳定需求')?.value ?? 0.5
  const patterns: string[] = []

  if (growth > 0.72) patterns.push('面对新机会时，倾向先看它是否能带来真实成长。')
  if (autonomy > 0.72) patterns.push('当选择牵涉长期方向时，很在意自己是否还有主动权。')
  if (stability > 0.7) patterns.push('当选择会影响生活底盘时，会先寻找可承受的边界。')
  if (hasAny(sourceText, ['失败', '错过', '遗憾'])) patterns.push('对错过机会或重复遗憾的敏感度较高。')
  if (!patterns.length) patterns.push('会在行动空间、关系影响和现实约束之间反复校准。')

  return patterns
}

const questionTitle = (rawQuestion: string) => {
  const cleaned = rawQuestion.trim().replace(/[？?。.!！]/g, '')
  if (cleaned.length <= 18) return cleaned
  return `${cleaned.slice(0, 18)}...`
}

const optionSetFor = (rawQuestion: string): DecisionOption[] => {
  const text = rawQuestion.toLowerCase()
  const make = (a: string, b: string, c: string): DecisionOption[] => [
    { id: uid('opt'), name: a, description: '沿着这个选择继续展开一条世界线。', source: 'user' },
    { id: uid('opt'), name: b, description: '展开与当前选择相反或保留现状的世界线。', source: 'system' },
    { id: uid('opt'), name: c, description: '展开折中、延迟或小规模试探的世界线。', source: 'hybrid' },
  ]

  if (text.includes('辞职') || text.includes('离职')) return make('离开当前工作', '继续留在当前岗位', '先调整边界并延迟决定')
  if (text.includes('考研') || text.includes('读研')) return make('投入考研准备', '暂不考研进入工作', '边工作边保留备考窗口')
  if (text.includes('城市') || text.includes('搬')) return make('去另一座城市', '留在当前城市', '先短期试住或远程试探')
  if (text.includes('关系') || text.includes('分手') || text.includes('继续一段')) return make('继续这段关系', '结束这段关系', '暂缓决定并认真沟通')
  if (text.includes('offer') || text.includes('工作机会')) return make('接受这份 Offer', '拒绝并继续寻找', '争取更多信息后再决定')
  if (text.includes('转行')) return make('开始转行', '留在原方向', '用副项目试探新方向')
  if (text.includes('创业')) return make('继续创业', '暂停创业回到稳定路径', '收缩范围验证一个小机会')

  return make('迈向这个选择', '保持当前路径', '用一个月做小规模试探')
}

const buildNarrative = (
  option: DecisionOption,
  index: number,
  horizon: TimelineNode['horizon'],
  user: UserProfile,
  persona: PersonaSnapshot | null,
) => {
  const identity = user.currentIdentity || '现在的你'
  const goal = user.currentGoals || '眼前最重要的目标'
  const personaHint = persona?.decisionPatterns.at(0) ?? '你会在现实约束和内心期待之间反复校准'

  const month = [
    `你开始把生活节奏向「${option.name}」倾斜，最先变化的是时间分配和注意力。${identity}的日常会出现新的摩擦，也会出现一点久违的清醒。`,
    `你暂时守住现有路径，生活表面更稳定，但关于「另一种可能」的念头还会时不时出现。你会更仔细地观察哪些不满是真的，哪些只是疲惫。`,
    `你把选择拆成一个较小的试验，先保留退路，再收集现实信号。这个月的重点不是定终局，而是看见自己在压力下的真实反应。`,
  ]

  const halfYear = [
    `半年后，这条路开始显露代价和收益。你可能获得更多与${goal}相关的经验，也需要承受更连续的不确定感。`,
    `半年后，原本的秩序让你恢复了一部分能量。与此同时，你会更清楚自己当初想改变的部分是否仍然存在。`,
    `半年后，你手里会多一些证据：哪些事情能兼顾，哪些事情其实不能。你对自己的承压边界会有更具体的认识。`,
  ]

  const year = [
    `一年后，你可能已经更像一个主动选择过的人。${personaHint}，这会成为你重新理解自己的一个章节。`,
    `一年后，你保留了较完整的生活底盘，也可能需要重新寻找让自己生长的入口。这个结果不一定安静，但会更可控。`,
    `一年后，这条折中路会把你带到更了解自己的地方。你未必得到一个漂亮答案，但会知道哪些代价不该再含糊。`,
  ]

  const source = horizon === '一个月后' ? month : horizon === '半年后' ? halfYear : year
  return source[index] ?? source[2]
}

const stateChangesFor = (index: number, horizon: TimelineNode['horizon']) => {
  const multiplier = horizon === '一个月后' ? 0.45 : horizon === '半年后' ? 0.75 : 1
  const base = [
    { 成长: 0.78, 稳定: 0.42, 自由: 0.68, 压力: 0.74, 关系: 0.5 },
    { 成长: 0.48, 稳定: 0.78, 自由: 0.46, 压力: 0.44, 关系: 0.58 },
    { 成长: 0.66, 稳定: 0.58, 自由: 0.62, 压力: 0.66, 关系: 0.54 },
  ][index]

  return Object.fromEntries(Object.entries(base).map(([key, value]) => [key, clamp(value * multiplier, 0.18, 0.9)]))
}

const generateWorlds = (
  decision: Decision,
  user: UserProfile,
  persona: PersonaSnapshot | null,
): ParallelWorld[] => {
  const names = ['世界线 A', '世界线 B', '世界线 C']

  return decision.options.map((option, index) => {
    const timeline: TimelineNode[] = (['一个月后', '半年后', '一年后'] as TimelineNode['horizon'][]).map((horizon) => ({
      horizon,
      narrative: buildNarrative(option, index, horizon, user, persona),
      keyEvents:
        index === 0
          ? ['节奏重新分配', '新任务或新人际关系出现']
          : index === 1
            ? ['现有秩序被保留', '对未选择路径的关注增加']
            : ['小范围试验启动', '保留选择窗口'],
      stateChanges: stateChangesFor(index, horizon),
      confidence: clamp(0.78 - index * 0.04 - (horizon === '一年后' ? 0.1 : 0)),
    }))

    return {
      id: uid('world'),
      optionId: option.id,
      name: `${names[index]}：${option.name}`,
      summary:
        index === 0
          ? '这条世界线强调行动后的新局面，变化更快，也更考验承压能力。'
          : index === 1
            ? '这条世界线保留更多稳定性，让你观察现状能否被重新修复。'
            : '这条世界线把选择拆小，用有限试验换取更清晰的自我证据。',
      assumptions: [
        { content: '当前人生档案中的阶段经历和价值排序仍然有效。', confidence: 0.74 },
        { content: '外部环境没有发生极端突变。', confidence: 0.62 },
      ],
      timeline,
      turningPoints:
        index === 0
          ? ['第一件真实反馈出现时', '原有关系或责任开始要求你表态时']
          : index === 1
            ? ['旧问题再次出现时', '你发现稳定和停滞的边界时']
            : ['试验期限结束时', '你需要决定是否继续投入时'],
      selfPortrait:
        index === 0
          ? '更像一个愿意承担变化后果的人，但也需要学习照顾自己的恢复能力。'
          : index === 1
            ? '更像一个先守住生活底盘的人，在安全感中重新辨认真正想改变的东西。'
            : '更像一个把人生当作可校准系统的人，用小步试探减少模糊焦虑。',
      confidence: clamp(0.76 - index * 0.05),
    }
  })
}

const progressPlan: Array<{ stage: SimulationStatus; progress: number; message: string }> = [
  { stage: 'context_building', progress: 18, message: '正在读取你的人生经历...' },
  { stage: 'planning', progress: 36, message: '正在展开不同选择...' },
  { stage: 'simulating', progress: 64, message: '正在生成不同世界线...' },
  { stage: 'comparing', progress: 82, message: '正在整理世界线之间的差异...' },
  { stage: 'generating_result', progress: 94, message: '正在生成可查看的人生结局...' },
]

export const persistIfState = (state: IfState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export const useIfStore = defineStore('if-product', {
  state: (): IfState => readState(),

  getters: {
    currentUser(state): UserProfile | null {
      return state.users.find((user) => user.id === state.currentUserId) ?? null
    },
    userStages(state): LifeStage[] {
      const user = state.users.find((item) => item.id === state.currentUserId) ?? null
      return state.stages.filter((stage) => scopeMatches(stage, user))
    },
    currentPersona(state): PersonaSnapshot | null {
      const user = state.users.find((item) => item.id === state.currentUserId) ?? null
      return (
        state.personaSnapshots
          .filter((persona) => scopeMatches(persona, user))
          .sort((a, b) => b.version - a.version)[0] ?? null
      )
    },
    userDecisions(state): Decision[] {
      const user = state.users.find((item) => item.id === state.currentUserId) ?? null
      return state.decisions
        .filter((decision) => scopeMatches(decision, user))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    },
    userSimulations(state): SimulationJob[] {
      const user = state.users.find((item) => item.id === state.currentUserId) ?? null
      return state.simulations
        .filter((job) => scopeMatches(job, user))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    },
    visibleAuditEvents(state): AuditEvent[] {
      const user = state.users.find((item) => item.id === state.currentUserId) ?? null
      return state.auditEvents
        .filter((event) => scopeMatches(event, user))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 80)
    },
    onboardingComplete(): boolean {
      return Boolean(this.currentPersona)
    },
    completedRequiredStages(): number {
      return this.userStages.filter((stage) => stage.required && stage.answer.completed).length
    },
  },

  actions: {
    login(payload: LoginPayload) {
      const email = payload.email.trim().toLowerCase()
      let user = this.users.find((item) => item.email.toLowerCase() === email)

      if (!user) {
        const createdAt = now()
        user = {
          id: uid('user'),
          tenantId: uid('tenant'),
          name: payload.name.trim() || '未命名玩家',
          email,
          birthYear: new Date().getFullYear() - 24,
          currentIdentity: '正在探索下一步的人',
          currentStatus: '',
          currentGoals: '',
          resources: '',
          constraints: '',
          locale: 'zh-CN',
          createdAt,
          updatedAt: createdAt,
        }
        this.users.push(user)
      } else {
        user.name = payload.name.trim() || user.name
        user.updatedAt = now()
      }

      this.currentUserId = user.id
      this.ensureStages()
      this.logAudit('login', 'user', user.id)
    },

    logout() {
      this.currentUserId = null
    },

    ensureStages() {
      const user = this.currentUser
      if (!user) return
      const existing = this.stages.filter((stage) => scopeMatches(stage, user))
      const age = Math.max(1, new Date().getFullYear() - user.birthYear)
      const createdAt = now()

      for (const template of stageTemplates) {
        if (existing.some((stage) => stage.type === template.type)) continue
        this.stages.push({
          id: uid('stage'),
          tenantId: user.tenantId,
          userId: user.id,
          ...template,
          required: asRequired(template.type, age),
          answer: blankAnswer(),
          createdAt,
          updatedAt: createdAt,
        })
      }

      for (const stage of this.stages.filter((item) => scopeMatches(item, user))) {
        stage.required = asRequired(stage.type, age)
      }
    },

    saveBasicProfile(payload: BasicProfilePayload) {
      const user = this.currentUser
      if (!user) return
      Object.assign(user, { ...payload, updatedAt: now() })
      this.ensureStages()
      this.logAudit('profile_updated', 'user', user.id)
    },

    saveStageAnswer(stageId: string, answer: StageAnswer) {
      const user = this.currentUser
      if (!user) return
      const stage = this.stages.find((item) => item.id === stageId && scopeMatches(item, user))
      if (!stage) return

      stage.answer = {
        ...answer,
        completed: Boolean(answer.self.trim() && answer.eventFact.trim() && answer.lastingImpact.trim() && answer.specialAnswer.trim()),
      }
      stage.updatedAt = now()
      this.logAudit('stage_saved', 'life_stage', stage.id)
    },

    generatePersona() {
      const user = this.currentUser
      if (!user) return null
      const completedStages = this.userStages.filter((stage) => stage.answer.completed)
      const sourceText = [
        user.currentStatus,
        user.currentGoals,
        user.resources,
        user.constraints,
        ...completedStages.flatMap((stage) => [
          stage.answer.self,
          stage.answer.eventFact,
          stage.answer.lastingImpact,
          stage.answer.specialAnswer,
          stage.answer.optionalNotes,
        ]),
      ].join('\n')

      const events: LifeEvent[] = completedStages
        .filter((stage) => stage.answer.eventFact.trim())
        .map((stage) => ({
          id: uid('evt'),
          tenantId: user.tenantId,
          userId: user.id,
          lifeStageId: stage.id,
          stageType: stage.type,
          title: `${stage.displayName}的重要事件`,
          fact: stage.answer.eventFact,
          userInterpretation: stage.answer.lastingImpact,
          systemInference: `这件事可能影响了你在「${stage.specialQuestion.replace('？', '')}」上的自我理解。`,
          emotionalIntensity: hasAny(stage.answer.eventFact, ['失败', '失去', '冲突', '离开', '压力']) ? 0.76 : 0.58,
          currentRelevance: hasAny(stage.answer.lastingImpact, ['现在', '一直', '仍然', '重要']) ? 0.82 : 0.62,
          source: 'user_explicit',
          confidence: 0.86,
          confirmedByUser: true,
          createdAt: now(),
        }))

      const dimensions = createDimensions(sourceText)
      const timeline = completedStages.map((stage) => {
        const event = stage.answer.eventFact ? `；关键事件：${stage.answer.eventFact}` : ''
        return `${stage.displayName}：${stage.answer.self}${event}`
      })
      const summary = `现阶段的你是「${user.currentIdentity || '正在探索下一步的人'}」。你正在面对的现实状态是：${user.currentStatus || '尚未补充'}。从已有经历看，你会把选择放进成长、稳定、关系和主动权之间反复校准；这里不是定论，只是一个可以继续修正的人生档案。`
      const version = this.personaSnapshots.filter((item) => scopeMatches(item, user)).length + 1
      const createdAt = now()
      const persona: PersonaSnapshot = {
        id: uid('persona'),
        tenantId: user.tenantId,
        userId: user.id,
        version,
        summary,
        timeline,
        dimensions,
        keyEvents: events,
        decisionPatterns: inferDecisionPatterns(dimensions, sourceText),
        confirmedByUser: false,
        confidence: 0.72,
        createdAt,
        updatedAt: createdAt,
      }

      this.personaSnapshots.push(persona)
      this.logAudit('persona_generated', 'persona_snapshot', persona.id)
      return persona
    },

    updatePersona(payload: Pick<PersonaSnapshot, 'summary' | 'decisionPatterns' | 'dimensions'>) {
      const user = this.currentUser
      const persona = this.currentPersona
      if (!user || !persona || !scopeMatches(persona, user)) return
      persona.summary = payload.summary
      persona.decisionPatterns = payload.decisionPatterns
      persona.dimensions = payload.dimensions
      persona.confirmedByUser = true
      persona.updatedAt = now()
      this.logAudit('persona_confirmed', 'persona_snapshot', persona.id)
    },

    createDecision(payload: DecisionPayload) {
      const user = this.currentUser
      if (!user) return null

      const createdAt = now()
      const options = optionSetFor(payload.rawQuestion)
      const decision: Decision = {
        id: uid('decision'),
        tenantId: user.tenantId,
        userId: user.id,
        title: questionTitle(payload.rawQuestion),
        rawQuestion: payload.rawQuestion.trim(),
        contextNotes: payload.contextNotes.trim(),
        options,
        status: 'simulating',
        createdAt,
        updatedAt: createdAt,
      }
      const job: SimulationJob = {
        id: uid('sim'),
        tenantId: user.tenantId,
        userId: user.id,
        decisionId: decision.id,
        status: 'pending',
        progress: 0,
        worlds: [],
        events: [],
        inputHash: btoa(unescape(encodeURIComponent(`${user.id}:${payload.rawQuestion}:${createdAt}`))).slice(0, 24),
        createdAt,
        updatedAt: createdAt,
      }

      this.decisions.push(decision)
      this.simulations.push(job)
      this.logAudit('decision_created', 'decision', decision.id)
      this.runSimulation(job.id)
      return job.id
    },

    runSimulation(jobId: string) {
      if (runningJobs.has(jobId)) return
      const user = this.users.find((item) => item.id === this.currentUserId)
      const job = this.simulations.find((item) => item.id === jobId)
      if (!user || !job || job.status === 'completed' || job.status === 'cancelled') return

      runningJobs.add(jobId)
      let stepIndex = 0

      const advance = () => {
        const freshJob = this.simulations.find((item) => item.id === jobId)
        const freshUser = this.users.find((item) => item.id === freshJob?.userId)
        const decision = this.decisions.find((item) => item.id === freshJob?.decisionId)

        if (!freshJob || !freshUser || !decision || freshJob.status === 'cancelled') {
          runningJobs.delete(jobId)
          return
        }

        const step = progressPlan[stepIndex]
        if (step) {
          freshJob.status = step.stage
          freshJob.progress = step.progress
          freshJob.updatedAt = now()
          freshJob.events.push({
            id: uid('progress'),
            at: now(),
            stage: step.stage,
            message: step.message,
            progress: step.progress,
          })
          stepIndex += 1
          window.setTimeout(advance, 650)
          return
        }

        const persona =
          this.personaSnapshots
            .filter((item) => scopeMatches(item, freshUser))
            .sort((a, b) => b.version - a.version)[0] ?? null
        freshJob.worlds = generateWorlds(decision, freshUser, persona)
        freshJob.status = 'completed'
        freshJob.progress = 100
        freshJob.completedAt = now()
        freshJob.updatedAt = now()
        freshJob.events.push({
          id: uid('progress'),
          at: now(),
          stage: 'completed',
          message: '这个如果，开启了三种人生。',
          progress: 100,
        })
        decision.status = 'completed'
        decision.updatedAt = now()
        this.logAudit('simulation_completed', 'simulation_job', freshJob.id)
        runningJobs.delete(jobId)
      }

      window.setTimeout(advance, 300)
    },

    resumePendingJobs() {
      for (const job of this.userSimulations) {
        if (!['completed', 'cancelled', 'failed'].includes(job.status)) {
          this.runSimulation(job.id)
        }
      }
    },

    cancelSimulation(jobId: string) {
      const user = this.currentUser
      const job = this.simulations.find((item) => item.id === jobId && scopeMatches(item, user))
      if (!job) return
      job.status = 'cancelled'
      job.updatedAt = now()
      const decision = this.decisions.find((item) => item.id === job.decisionId)
      if (decision) {
        decision.status = 'cancelled'
        decision.updatedAt = now()
      }
    },

    exportCurrentUserData() {
      const user = this.currentUser
      if (!user) return ''
      const payload = {
        exportedAt: now(),
        user,
        lifeStages: this.userStages,
        personaSnapshots: this.personaSnapshots.filter((item) => scopeMatches(item, user)),
        decisions: this.userDecisions,
        simulations: this.userSimulations,
        auditEvents: this.visibleAuditEvents,
      }
      this.logAudit('data_exported', 'user', user.id)
      return JSON.stringify(payload, null, 2)
    },

    deleteCurrentUserData() {
      const user = this.currentUser
      if (!user) return
      this.logAudit('data_deleted', 'user', user.id)
      this.stages = this.stages.filter((item) => !scopeMatches(item, user))
      this.personaSnapshots = this.personaSnapshots.filter((item) => !scopeMatches(item, user))
      this.decisions = this.decisions.filter((item) => !scopeMatches(item, user))
      this.simulations = this.simulations.filter((item) => !scopeMatches(item, user))
      this.auditEvents = this.auditEvents.filter((item) => !scopeMatches(item, user))
      this.users = this.users.filter((item) => item.id !== user.id)
      this.currentUserId = null
    },

    findDecision(decisionId: string) {
      const user = this.currentUser
      return this.decisions.find((item) => item.id === decisionId && scopeMatches(item, user)) ?? null
    },

    findSimulation(jobId: string) {
      const user = this.currentUser
      return this.simulations.find((item) => item.id === jobId && scopeMatches(item, user)) ?? null
    },

    logAudit(action: AuditEvent['action'], targetType: string, targetId: string) {
      const user = this.currentUser
      if (!user) return
      this.auditEvents.push({
        id: uid('audit'),
        tenantId: user.tenantId,
        userId: user.id,
        action,
        targetType,
        targetId,
        requestId: uid('req'),
        createdAt: now(),
      })
    },
  },
})

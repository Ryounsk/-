export type StageType =
  | 'childhood'
  | 'early_adolescence'
  | 'late_adolescence'
  | 'youth_exploration'
  | 'social_life'
  | 'custom'

export type SimulationStatus =
  | 'pending'
  | 'context_building'
  | 'planning'
  | 'simulating'
  | 'comparing'
  | 'generating_result'
  | 'completed'
  | 'failed'
  | 'cancelled'

export interface UserProfile {
  id: string
  tenantId: string
  name: string
  email: string
  birthYear: number
  currentIdentity: string
  currentStatus: string
  currentGoals: string
  resources: string
  constraints: string
  locale: string
  createdAt: string
  updatedAt: string
}

export interface StageAnswer {
  self: string
  eventFact: string
  lastingImpact: string
  specialAnswer: string
  optionalNotes: string
  completed: boolean
}

export interface LifeStage {
  id: string
  tenantId: string
  userId: string
  type: StageType
  displayName: string
  ageRange: string
  educationHint: string
  required: boolean
  specialQuestion: string
  options: string[]
  answer: StageAnswer
  createdAt: string
  updatedAt: string
}

export interface LifeEvent {
  id: string
  tenantId: string
  userId: string
  lifeStageId: string
  stageType: StageType
  title: string
  fact: string
  userInterpretation: string
  systemInference: string
  emotionalIntensity: number
  currentRelevance: number
  source: 'user_explicit' | 'system_inference'
  confidence: number
  confirmedByUser: boolean
  createdAt: string
}

export interface PersonaDimension {
  label: string
  value: number
  confidence: number
  evidence: string
}

export interface PersonaSnapshot {
  id: string
  tenantId: string
  userId: string
  version: number
  summary: string
  timeline: string[]
  dimensions: PersonaDimension[]
  keyEvents: LifeEvent[]
  decisionPatterns: string[]
  confirmedByUser: boolean
  confidence: number
  createdAt: string
  updatedAt: string
}

export interface DecisionOption {
  id: string
  name: string
  description: string
  source: 'user' | 'system' | 'hybrid'
}

export interface Decision {
  id: string
  tenantId: string
  userId: string
  title: string
  rawQuestion: string
  contextNotes: string
  options: DecisionOption[]
  status: 'draft' | 'simulating' | 'completed' | 'cancelled'
  createdAt: string
  updatedAt: string
}

export interface TimelineNode {
  horizon: '一个月后' | '半年后' | '一年后'
  narrative: string
  keyEvents: string[]
  stateChanges: Record<string, number>
  confidence: number
}

export interface ParallelWorld {
  id: string
  optionId: string
  name: string
  summary: string
  assumptions: Array<{ content: string; confidence: number }>
  timeline: TimelineNode[]
  turningPoints: string[]
  selfPortrait: string
  confidence: number
}

export interface ProgressEvent {
  id: string
  at: string
  stage: SimulationStatus
  message: string
  progress: number
}

export interface SimulationJob {
  id: string
  tenantId: string
  userId: string
  decisionId: string
  status: SimulationStatus
  progress: number
  worlds: ParallelWorld[]
  events: ProgressEvent[]
  inputHash: string
  createdAt: string
  updatedAt: string
  completedAt?: string
}

export interface AuditEvent {
  id: string
  tenantId: string
  userId: string
  action:
    | 'login'
    | 'profile_updated'
    | 'stage_saved'
    | 'persona_generated'
    | 'persona_confirmed'
    | 'decision_created'
    | 'simulation_completed'
    | 'data_exported'
    | 'data_deleted'
  targetType: string
  targetId: string
  requestId: string
  createdAt: string
}

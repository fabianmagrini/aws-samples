export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  onboardingStatus: OnboardingStatus;
  createdAt: Date;
  preferences?: CustomerPreferences;
}

export type OnboardingStatus = 
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'needs_review';

export interface CustomerPreferences {
  communicationChannel: 'email' | 'sms' | 'phone';
  timezone: string;
  language: string;
}

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  required: boolean;
  order: number;
}

export interface AgentMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  metadata?: {
    tools_used?: string[];
    confidence?: number;
    evaluation_results?: EvaluationResult[];
  };
}

export interface EvaluationResult {
  dimension: string;
  score: number;
  feedback: string;
}

export interface KnowledgeBaseEntry {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  relevanceScore?: number;
  lastUpdated: Date;
}

export interface AgentConfig {
  modelId: string;
  temperature: number;
  maxTokens: number;
  policies: AgentPolicy[];
  tools: ToolConfig[];
}

export interface AgentPolicy {
  name: string;
  description: string;
  rules: string[];
  enabled: boolean;
}

export interface ToolConfig {
  name: string;
  type: 'lambda' | 'api' | 'browser' | 'knowledge_base';
  endpoint: string;
  authentication?: {
    type: 'iam' | 'api_key' | 'oauth';
    config: Record<string, any>;
  };
}
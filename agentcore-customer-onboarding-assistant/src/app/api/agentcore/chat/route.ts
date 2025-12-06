import { NextRequest, NextResponse } from 'next/server';
import { AgentCoreService } from '@/lib/agentcore';
import { AgentConfig } from '@/types';

const agentConfig: AgentConfig = {
  modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
  temperature: 0.7,
  maxTokens: 1000,
  policies: [
    {
      name: 'Professional Communication',
      description: 'Maintain professional tone in all interactions',
      rules: ['no personal information', 'professional tone'],
      enabled: true,
    },
    {
      name: 'Data Protection',
      description: 'Protect customer sensitive information',
      rules: ['no sharing personal data', 'secure handling'],
      enabled: true,
    },
  ],
  tools: [
    {
      name: 'knowledge_base',
      type: 'knowledge_base',
      endpoint: '/api/knowledge',
    },
    {
      name: 'onboarding',
      type: 'lambda',
      endpoint: '/api/onboarding',
    },
  ],
};

const agentService = new AgentCoreService(agentConfig);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, customerId, conversationHistory = [] } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const response = await agentService.processMessage(
      message,
      conversationHistory,
      customerId
    );

    return NextResponse.json(response);
  } catch (error) {
    console.error('AgentCore chat error:', error);
    return NextResponse.json(
      { error: 'Failed to process message' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'AgentCore service is running',
    modelId: agentConfig.modelId,
    policies: agentConfig.policies.map(p => ({ name: p.name, enabled: p.enabled })),
    tools: agentConfig.tools.map(t => ({ name: t.name, type: t.type })),
  });
}
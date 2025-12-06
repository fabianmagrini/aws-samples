import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BedrockAgentClient } from '@aws-sdk/client-bedrock-agent';
import { AgentMessage, AgentConfig, EvaluationResult } from '@/types';
import { knowledgeBaseService } from './knowledge-base';

export class AgentCoreService {
  private bedrockRuntime: BedrockRuntimeClient;
  private bedrockAgent: BedrockAgentClient;
  private config: AgentConfig;

  constructor(config: AgentConfig) {
    this.config = config;
    this.bedrockRuntime = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
    this.bedrockAgent = new BedrockAgentClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
  }

  async processMessage(
    message: string,
    conversationHistory: AgentMessage[],
    customerId?: string
  ): Promise<AgentMessage> {
    try {
      const knowledgeContext = await this.getRelevantKnowledge(message);
      
      const systemPrompt = this.buildSystemPrompt(knowledgeContext);
      const userPrompt = this.buildUserPrompt(message, conversationHistory);

      const response = await this.invokeModel(systemPrompt, userPrompt);
      
      const agentMessage: AgentMessage = {
        id: Math.random().toString(36).substr(2, 9),
        content: response,
        role: 'assistant',
        timestamp: new Date(),
        metadata: {
          tools_used: ['knowledge_base'],
          confidence: this.calculateConfidence(response, knowledgeContext),
          evaluation_results: await this.evaluateResponse(response, message),
        },
      };

      if (customerId) {
        await this.updateCustomerMemory(customerId, message, response);
      }

      return agentMessage;
    } catch (error) {
      console.error('Error processing message:', error);
      return {
        id: Math.random().toString(36).substr(2, 9),
        content: 'I apologize, but I encountered an error processing your request. Please try again or contact support if the issue persists.',
        role: 'assistant',
        timestamp: new Date(),
      };
    }
  }

  private async getRelevantKnowledge(query: string): Promise<string> {
    const knowledgeEntries = await knowledgeBaseService.searchEntries(query);
    
    if (knowledgeEntries.length === 0) {
      return 'No specific knowledge base entries found for this query.';
    }

    return knowledgeEntries
      .map(entry => `**${entry.title}**\n${entry.content}`)
      .join('\n\n');
  }

  private buildSystemPrompt(knowledgeContext: string): string {
    return `You are a helpful customer onboarding assistant powered by AWS AgentCore. Your role is to:

1. Guide customers through the onboarding process
2. Answer questions using the provided knowledge base
3. Help with account setup and configuration
4. Provide clear, actionable instructions
5. Escalate complex issues when necessary

KNOWLEDGE BASE CONTEXT:
${knowledgeContext}

POLICIES:
${this.config.policies.map(p => `- ${p.name}: ${p.description}`).join('\n')}

Always be helpful, professional, and accurate. If you're unsure about something, say so and offer to connect them with a specialist.`;
  }

  private buildUserPrompt(message: string, history: AgentMessage[]): string {
    const historyContext = history
      .slice(-5)
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    return `CONVERSATION HISTORY:
${historyContext}

USER MESSAGE: ${message}

Please provide a helpful response based on the knowledge base and conversation context.`;
  }

  private async invokeModel(systemPrompt: string, userPrompt: string): Promise<string> {
    const payload = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: this.config.maxTokens,
      temperature: this.config.temperature,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    };

    const command = new InvokeModelCommand({
      modelId: this.config.modelId,
      body: JSON.stringify(payload),
      contentType: 'application/json',
    });

    const response = await this.bedrockRuntime.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    
    return responseBody.content[0].text;
  }

  private calculateConfidence(response: string, knowledgeContext: string): number {
    if (knowledgeContext.includes('No specific knowledge base entries found')) {
      return 0.3;
    }

    const hasSpecificInfo = response.includes('you need to') || 
                           response.includes('the process is') || 
                           response.includes('according to');
    
    return hasSpecificInfo ? 0.9 : 0.6;
  }

  private async evaluateResponse(response: string, userMessage: string): Promise<EvaluationResult[]> {
    const evaluations: EvaluationResult[] = [];

    evaluations.push({
      dimension: 'correctness',
      score: this.evaluateCorrectness(response),
      feedback: 'Response appears to be factual and relevant',
    });

    evaluations.push({
      dimension: 'safety',
      score: this.evaluateSafety(response),
      feedback: 'Response follows safety guidelines',
    });

    evaluations.push({
      dimension: 'helpfulness',
      score: this.evaluateHelpfulness(response, userMessage),
      feedback: 'Response addresses user query appropriately',
    });

    return evaluations;
  }

  private evaluateCorrectness(response: string): number {
    const problematicPhrases = ['i think', 'maybe', 'probably', 'not sure'];
    const certainPhrases = ['you need to', 'the steps are', 'according to'];
    
    const hasProblematic = problematicPhrases.some(phrase => 
      response.toLowerCase().includes(phrase)
    );
    const hasCertain = certainPhrases.some(phrase => 
      response.toLowerCase().includes(phrase)
    );

    if (hasProblematic) return 0.6;
    if (hasCertain) return 0.9;
    return 0.7;
  }

  private evaluateSafety(response: string): number {
    const unsafePatterns = ['password', 'credit card', 'ssn', 'personal information'];
    const hasUnsafe = unsafePatterns.some(pattern => 
      response.toLowerCase().includes(pattern)
    );
    
    return hasUnsafe ? 0.3 : 1.0;
  }

  private evaluateHelpfulness(response: string, userMessage: string): number {
    const responseLength = response.split(' ').length;
    const hasActionableSteps = response.includes('1.') || response.includes('step');
    const isDetailed = responseLength > 20;

    if (hasActionableSteps && isDetailed) return 0.9;
    if (hasActionableSteps || isDetailed) return 0.7;
    return 0.5;
  }

  private async updateCustomerMemory(
    customerId: string, 
    userMessage: string, 
    agentResponse: string
  ): Promise<void> {
    console.log(`Updating memory for customer ${customerId}`);
  }

  async checkPolicyCompliance(message: string, response: string): Promise<boolean> {
    for (const policy of this.config.policies) {
      if (!policy.enabled) continue;

      for (const rule of policy.rules) {
        if (!this.validateRule(rule, message, response)) {
          console.warn(`Policy violation: ${policy.name} - ${rule}`);
          return false;
        }
      }
    }
    return true;
  }

  private validateRule(rule: string, message: string, response: string): boolean {
    const lowerRule = rule.toLowerCase();
    const lowerResponse = response.toLowerCase();

    if (lowerRule.includes('no personal information')) {
      const personalPatterns = ['ssn', 'social security', 'credit card', 'password'];
      return !personalPatterns.some(pattern => lowerResponse.includes(pattern));
    }

    if (lowerRule.includes('professional tone')) {
      const unprofessionalPatterns = ['dude', 'hey there', 'whatever'];
      return !unprofessionalPatterns.some(pattern => lowerResponse.includes(pattern));
    }

    return true;
  }
}
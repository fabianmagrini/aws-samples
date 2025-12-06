import * as cdk from 'aws-cdk-lib';
import * as bedrock from 'aws-cdk-lib/aws-bedrock';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export interface BedrockAgentStackProps extends cdk.StackProps {
  appName: string;
  modelId?: string;
  agentInstruction?: string;
}

export class BedrockAgentStack extends cdk.Stack {
  public readonly agent: bedrock.CfnAgent;
  public readonly agentAlias: bedrock.CfnAgentAlias;
  public readonly agentId: string;
  public readonly agentAliasId: string;

  constructor(scope: Construct, id: string, props: BedrockAgentStackProps) {
    super(scope, id, props);

    const { appName, modelId, agentInstruction } = props;

    // Default model ID
    const foundationModel = modelId || 'anthropic.claude-3-sonnet-20240229-v1:0';

    // Default agent instruction
    const instruction = agentInstruction || `You are a helpful customer onboarding assistant.
Help customers complete their onboarding process, answer questions about the service,
and guide them through setup steps. Be friendly, professional, and thorough in your responses.`;

    // Create IAM role for Bedrock Agent
    const agentRole = new iam.Role(this, 'AgentRole', {
      roleName: `${appName}-bedrock-agent-role`,
      assumedBy: new iam.ServicePrincipal('bedrock.amazonaws.com'),
      description: 'Role for Bedrock Agent to invoke foundation models',
    });

    // Add permissions to invoke Bedrock models
    agentRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'bedrock:InvokeModel',
          'bedrock:InvokeModelWithResponseStream',
        ],
        resources: [
          `arn:aws:bedrock:${this.region}::foundation-model/${foundationModel}`,
          `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-*`,
        ],
      })
    );

    // Create Bedrock Agent
    this.agent = new bedrock.CfnAgent(this, 'CustomerOnboardingAgent', {
      agentName: `${appName}-agent`,
      agentResourceRoleArn: agentRole.roleArn,
      foundationModel: foundationModel,
      instruction: instruction,
      description: 'AI-powered customer onboarding assistant with self-service capabilities',
      idleSessionTtlInSeconds: 600,
      // Optional: Add tags
      tags: {
        Application: appName,
        Environment: this.stackName,
        ManagedBy: 'CDK',
      },
    });

    this.agentId = this.agent.attrAgentId;

    // Prepare the agent (required before creating alias)
    const agentPrepare = new cdk.CustomResource(this, 'PrepareAgent', {
      serviceToken: this.createPrepareAgentProvider().serviceToken,
      properties: {
        AgentId: this.agentId,
        Region: this.region,
      },
    });
    agentPrepare.node.addDependency(this.agent);

    // Create Agent Alias
    this.agentAlias = new bedrock.CfnAgentAlias(this, 'ProductionAlias', {
      agentId: this.agentId,
      agentAliasName: 'production',
      description: 'Production alias for customer onboarding agent',
    });
    this.agentAlias.node.addDependency(agentPrepare);

    this.agentAliasId = this.agentAlias.attrAgentAliasId;

    // Outputs
    new cdk.CfnOutput(this, 'AgentId', {
      value: this.agentId,
      description: 'Bedrock Agent ID',
      exportName: `${appName}-agent-id`,
    });

    new cdk.CfnOutput(this, 'AgentAliasId', {
      value: this.agentAliasId,
      description: 'Bedrock Agent Alias ID',
      exportName: `${appName}-agent-alias-id`,
    });

    new cdk.CfnOutput(this, 'AgentArn', {
      value: this.agent.attrAgentArn,
      description: 'Bedrock Agent ARN',
      exportName: `${appName}-agent-arn`,
    });
  }

  private createPrepareAgentProvider(): cdk.custom_resources.Provider {
    const onEvent = new cdk.aws_lambda.Function(this, 'PrepareAgentFunction', {
      runtime: cdk.aws_lambda.Runtime.PYTHON_3_12,
      handler: 'index.handler',
      code: cdk.aws_lambda.Code.fromInline(`
import json
import boto3
import time

bedrock = boto3.client('bedrock-agent')

def handler(event, context):
    print(f"Event: {json.dumps(event)}")

    request_type = event['RequestType']
    agent_id = event['ResourceProperties']['AgentId']

    if request_type == 'Create' or request_type == 'Update':
        try:
            # Prepare the agent
            response = bedrock.prepare_agent(agentId=agent_id)
            print(f"Prepare agent response: {response}")

            # Wait for agent to be prepared
            max_attempts = 30
            for i in range(max_attempts):
                agent = bedrock.get_agent(agentId=agent_id)
                status = agent['agent']['agentStatus']
                print(f"Agent status: {status}")

                if status in ['PREPARED', 'CREATING']:
                    break

                if status == 'FAILED':
                    raise Exception(f"Agent preparation failed")

                time.sleep(10)

            return {
                'PhysicalResourceId': agent_id,
                'Data': {
                    'AgentId': agent_id,
                    'Status': status
                }
            }
        except Exception as e:
            print(f"Error: {str(e)}")
            raise

    elif request_type == 'Delete':
        # Nothing to do on delete
        return {
            'PhysicalResourceId': agent_id
        }

    return {
        'PhysicalResourceId': agent_id
    }
      `),
      timeout: cdk.Duration.minutes(15),
      initialPolicy: [
        new iam.PolicyStatement({
          actions: [
            'bedrock:PrepareAgent',
            'bedrock:GetAgent',
          ],
          resources: ['*'],
        }),
      ],
    });

    return new cdk.custom_resources.Provider(this, 'PrepareAgentProvider', {
      onEventHandler: onEvent,
    });
  }
}

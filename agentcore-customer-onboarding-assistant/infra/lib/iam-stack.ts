import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export interface IamStackProps extends cdk.StackProps {
  appName: string;
}

export class IamStack extends cdk.Stack {
  public readonly lambdaExecutionRole: iam.Role;
  public readonly bedrockPolicy: iam.ManagedPolicy;
  public readonly agentCorePolicy: iam.ManagedPolicy;

  constructor(scope: Construct, id: string, props: IamStackProps) {
    super(scope, id, props);

    const { appName } = props;

    // Bedrock Access Policy
    this.bedrockPolicy = new iam.ManagedPolicy(this, 'BedrockPolicy', {
      managedPolicyName: `${appName}-bedrock-policy`,
      description: 'Bedrock model access for customer onboarding application',
      statements: [
        new iam.PolicyStatement({
          effect: iam.Effect.ALLOW,
          actions: [
            'bedrock:InvokeModel',
            'bedrock:InvokeModelWithResponseStream',
          ],
          resources: [
            `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0`,
            `arn:aws:bedrock:${this.region}::foundation-model/anthropic.claude-*`,
          ],
        }),
      ],
    });

    // AgentCore Access Policy
    this.agentCorePolicy = new iam.ManagedPolicy(this, 'AgentCorePolicy', {
      managedPolicyName: `${appName}-agentcore-policy`,
      description: 'AgentCore access for customer onboarding application',
      statements: [
        new iam.PolicyStatement({
          effect: iam.Effect.ALLOW,
          actions: [
            'bedrock-agent:InvokeAgent',
            'bedrock-agent:GetAgent',
            'bedrock-agent:ListAgents',
            'bedrock-agent-runtime:InvokeAgent',
            'bedrock-agent-runtime:Retrieve',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          effect: iam.Effect.ALLOW,
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
          ],
          resources: [
            `arn:aws:logs:${this.region}:${this.account}:log-group:/aws/${appName}/*`,
          ],
        }),
      ],
    });

    // Lambda Execution Role
    this.lambdaExecutionRole = new iam.Role(this, 'LambdaExecutionRole', {
      roleName: `${appName}-lambda-execution-role`,
      description: 'Execution role for customer onboarding Lambda functions',
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
        this.bedrockPolicy,
        this.agentCorePolicy,
      ],
    });

    // ECS Task Execution Role (for Fargate deployment option)
    const ecsTaskExecutionRole = new iam.Role(this, 'EcsTaskExecutionRole', {
      roleName: `${appName}-ecs-task-execution-role`,
      description: 'Execution role for ECS tasks',
      assumedBy: new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AmazonECSTaskExecutionRolePolicy'),
      ],
    });

    // ECS Task Role (for application permissions)
    const ecsTaskRole = new iam.Role(this, 'EcsTaskRole', {
      roleName: `${appName}-ecs-task-role`,
      description: 'Task role for ECS containers',
      assumedBy: new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
      managedPolicies: [
        this.bedrockPolicy,
        this.agentCorePolicy,
      ],
    });

    // Amplify Service Role
    const amplifyRole = new iam.Role(this, 'AmplifyRole', {
      roleName: `${appName}-amplify-role`,
      description: 'Service role for Amplify hosting',
      assumedBy: new iam.ServicePrincipal('amplify.amazonaws.com'),
      managedPolicies: [
        this.bedrockPolicy,
        this.agentCorePolicy,
      ],
    });

    // Outputs
    new cdk.CfnOutput(this, 'LambdaExecutionRoleArn', {
      value: this.lambdaExecutionRole.roleArn,
      description: 'ARN of the Lambda execution role',
      exportName: `${appName}-lambda-role-arn`,
    });

    new cdk.CfnOutput(this, 'EcsTaskExecutionRoleArn', {
      value: ecsTaskExecutionRole.roleArn,
      description: 'ARN of the ECS task execution role',
      exportName: `${appName}-ecs-execution-role-arn`,
    });

    new cdk.CfnOutput(this, 'EcsTaskRoleArn', {
      value: ecsTaskRole.roleArn,
      description: 'ARN of the ECS task role',
      exportName: `${appName}-ecs-task-role-arn`,
    });

    new cdk.CfnOutput(this, 'AmplifyRoleArn', {
      value: amplifyRole.roleArn,
      description: 'ARN of the Amplify service role',
      exportName: `${appName}-amplify-role-arn`,
    });
  }
}

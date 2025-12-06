#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { IamStack } from '../lib/iam-stack';
import { BedrockAgentStack } from '../lib/bedrock-agent-stack';
import { MonitoringStack } from '../lib/monitoring-stack';
import { LambdaDeploymentStack } from '../lib/lambda-deployment-stack';
import { AmplifyDeploymentStack } from '../lib/amplify-deployment-stack';

const app = new cdk.App();

// Configuration from context or environment variables
const config = {
  appName: app.node.tryGetContext('appName') || process.env.APP_NAME || 'customer-onboarding',
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  deploymentType: app.node.tryGetContext('deploymentType') || process.env.DEPLOYMENT_TYPE || 'lambda',
  modelId: app.node.tryGetContext('modelId') || process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
  alertEmail: app.node.tryGetContext('alertEmail') || process.env.ALERT_EMAIL,
  repository: app.node.tryGetContext('repository') || process.env.GITHUB_REPOSITORY,
  githubToken: app.node.tryGetContext('githubToken') || process.env.GITHUB_TOKEN,
};

// Create IAM Stack
const iamStack = new IamStack(app, `${config.appName}-iam-stack`, {
  appName: config.appName,
  env: config.env,
  description: 'IAM roles and policies for customer onboarding application',
});

// Create Bedrock Agent Stack
const agentStack = new BedrockAgentStack(app, `${config.appName}-agent-stack`, {
  appName: config.appName,
  modelId: config.modelId,
  env: config.env,
  description: 'Bedrock Agent for customer onboarding',
});
agentStack.addDependency(iamStack);

// Create Monitoring Stack
const monitoringStack = new MonitoringStack(app, `${config.appName}-monitoring-stack`, {
  appName: config.appName,
  alertEmail: config.alertEmail,
  retentionDays: 30,
  env: config.env,
  description: 'CloudWatch logs and monitoring for customer onboarding',
});

// Create Deployment Stack based on deployment type
if (config.deploymentType === 'lambda') {
  const lambdaStack = new LambdaDeploymentStack(app, `${config.appName}-lambda-stack`, {
    appName: config.appName,
    executionRole: iamStack.lambdaExecutionRole,
    agentId: agentStack.agentId,
    agentAliasId: agentStack.agentAliasId,
    modelId: config.modelId,
    logGroup: monitoringStack.apiLogGroup,
    env: config.env,
    description: 'Lambda-based deployment for customer onboarding',
  });
  lambdaStack.addDependency(iamStack);
  lambdaStack.addDependency(agentStack);
  lambdaStack.addDependency(monitoringStack);
} else if (config.deploymentType === 'amplify') {
  if (!config.repository) {
    throw new Error('GITHUB_REPOSITORY must be set for Amplify deployment');
  }

  const amplifyStack = new AmplifyDeploymentStack(app, `${config.appName}-amplify-stack`, {
    appName: config.appName,
    repository: config.repository,
    githubToken: config.githubToken,
    agentId: agentStack.agentId,
    agentAliasId: agentStack.agentAliasId,
    modelId: config.modelId,
    env: config.env,
    description: 'Amplify-based deployment for customer onboarding',
  });
  amplifyStack.addDependency(iamStack);
  amplifyStack.addDependency(agentStack);
}

// Add tags to all stacks
cdk.Tags.of(app).add('Application', config.appName);
cdk.Tags.of(app).add('ManagedBy', 'CDK');
cdk.Tags.of(app).add('Environment', app.node.tryGetContext('environment') || 'production');

app.synth();

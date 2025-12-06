import * as cdk from 'aws-cdk-lib';
import * as amplify from 'aws-cdk-lib/aws-amplify';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';

export interface AmplifyDeploymentStackProps extends cdk.StackProps {
  appName: string;
  repository: string;
  branch?: string;
  githubToken?: string;
  agentId: string;
  agentAliasId: string;
  modelId?: string;
  amplifyRole?: iam.Role;
}

export class AmplifyDeploymentStack extends cdk.Stack {
  public readonly amplifyApp: amplify.CfnApp;
  public readonly amplifyBranch: amplify.CfnBranch;

  constructor(scope: Construct, id: string, props: AmplifyDeploymentStackProps) {
    super(scope, id, props);

    const {
      appName,
      repository,
      branch = 'main',
      githubToken,
      agentId,
      agentAliasId,
      modelId,
      amplifyRole,
    } = props;

    const foundationModel = modelId || 'anthropic.claude-3-sonnet-20240229-v1:0';

    // Create or use provided Amplify service role
    const serviceRole = amplifyRole || new iam.Role(this, 'AmplifyRole', {
      roleName: `${appName}-amplify-role`,
      assumedBy: new iam.ServicePrincipal('amplify.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AdministratorAccess-Amplify'),
      ],
    });

    // Add Bedrock permissions
    serviceRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'bedrock:InvokeModel',
          'bedrock:InvokeModelWithResponseStream',
          'bedrock-agent:InvokeAgent',
          'bedrock-agent-runtime:InvokeAgent',
        ],
        resources: ['*'],
      })
    );

    // Get GitHub token from Secrets Manager if provided
    let accessToken: string | undefined;
    if (githubToken) {
      // If token is provided, it's assumed to be a secret ARN or name
      const secret = secretsmanager.Secret.fromSecretNameV2(
        this,
        'GitHubToken',
        githubToken
      );
      accessToken = secret.secretValue.unsafeUnwrap();
    }

    // Create Amplify App
    this.amplifyApp = new amplify.CfnApp(this, 'AmplifyApp', {
      name: appName,
      repository: repository,
      accessToken: accessToken,
      platform: 'WEB_COMPUTE',
      iamServiceRole: serviceRole.roleArn,
      buildSpec: `
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
      - .next/cache/**/*
`,
      environmentVariables: [
        {
          name: 'AWS_REGION',
          value: this.region,
        },
        {
          name: 'BEDROCK_MODEL_ID',
          value: foundationModel,
        },
        {
          name: 'AGENTCORE_AGENT_ID',
          value: agentId,
        },
        {
          name: 'AGENTCORE_AGENT_ALIAS_ID',
          value: agentAliasId,
        },
        {
          name: 'NEXT_PUBLIC_APP_URL',
          value: `https://${branch}.${appName}.amplifyapp.com`,
        },
        {
          name: '_LIVE_UPDATES',
          value: JSON.stringify([
            {
              pkg: 'next',
              type: 'internal',
              version: 'latest',
            },
          ]),
        },
      ],
      customRules: [
        {
          source: '/<*>',
          target: '/index.html',
          status: '404-200',
        },
      ],
    });

    // Create branch
    this.amplifyBranch = new amplify.CfnBranch(this, 'AmplifyBranch', {
      appId: this.amplifyApp.attrAppId,
      branchName: branch,
      enableAutoBuild: true,
      enablePullRequestPreview: true,
      framework: 'Next.js - SSR',
      stage: 'PRODUCTION',
    });

    // Outputs
    new cdk.CfnOutput(this, 'AmplifyAppId', {
      value: this.amplifyApp.attrAppId,
      description: 'Amplify App ID',
      exportName: `${appName}-amplify-app-id`,
    });

    new cdk.CfnOutput(this, 'AmplifyAppUrl', {
      value: `https://${branch}.${this.amplifyApp.attrAppId}.amplifyapp.com`,
      description: 'Amplify App URL',
      exportName: `${appName}-amplify-url`,
    });

    new cdk.CfnOutput(this, 'AmplifyConsoleUrl', {
      value: `https://console.aws.amazon.com/amplify/home?region=${this.region}#/${this.amplifyApp.attrAppId}`,
      description: 'Amplify Console URL',
    });
  }
}

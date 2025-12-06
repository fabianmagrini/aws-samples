import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayv2_integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

export interface LambdaDeploymentStackProps extends cdk.StackProps {
  appName: string;
  executionRole: iam.Role;
  agentId: string;
  agentAliasId: string;
  modelId?: string;
  logGroup: logs.LogGroup;
}

export class LambdaDeploymentStack extends cdk.Stack {
  public readonly apiFunction: lambda.Function;
  public readonly httpApi: apigatewayv2.HttpApi;
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props: LambdaDeploymentStackProps) {
    super(scope, id, props);

    const { appName, executionRole, agentId, agentAliasId, modelId, logGroup } = props;

    const foundationModel = modelId || 'anthropic.claude-3-sonnet-20240229-v1:0';

    // Create Lambda Layer for node_modules
    const dependenciesLayer = new lambda.LayerVersion(this, 'DependenciesLayer', {
      layerVersionName: `${appName}-dependencies`,
      code: lambda.Code.fromAsset('.', {
        bundling: {
          image: lambda.Runtime.NODEJS_20_X.bundlingImage,
          command: [
            'bash',
            '-c',
            [
              'mkdir -p /asset-output/nodejs',
              'cp package.json package-lock.json /asset-output/nodejs/',
              'cd /asset-output/nodejs',
              'npm ci --production --omit=dev',
              'rm package.json package-lock.json',
            ].join(' && '),
          ],
        },
      }),
      compatibleRuntimes: [lambda.Runtime.NODEJS_18_X, lambda.Runtime.NODEJS_20_X],
      description: 'Dependencies for customer onboarding application',
    });

    // Create Lambda function for Next.js API
    this.apiFunction = new lambda.Function(this, 'ApiFunction', {
      functionName: `${appName}-api`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('.next/standalone', {
        exclude: ['node_modules'],
      }),
      role: executionRole,
      timeout: cdk.Duration.seconds(30),
      memorySize: 1024,
      environment: {
        AWS_REGION: this.region,
        BEDROCK_MODEL_ID: foundationModel,
        AGENTCORE_AGENT_ID: agentId,
        AGENTCORE_AGENT_ALIAS_ID: agentAliasId,
        NODE_ENV: 'production',
      },
      layers: [dependenciesLayer],
      logGroup: logGroup,
      tracing: lambda.Tracing.ACTIVE,
    });

    // Create HTTP API Gateway
    this.httpApi = new apigatewayv2.HttpApi(this, 'HttpApi', {
      apiName: `${appName}-api`,
      description: 'HTTP API for customer onboarding application',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [
          apigatewayv2.CorsHttpMethod.GET,
          apigatewayv2.CorsHttpMethod.POST,
          apigatewayv2.CorsHttpMethod.PUT,
          apigatewayv2.CorsHttpMethod.DELETE,
          apigatewayv2.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: ['*'],
        maxAge: cdk.Duration.days(1),
      },
    });

    // Create Lambda integration
    const lambdaIntegration = new apigatewayv2_integrations.HttpLambdaIntegration(
      'LambdaIntegration',
      this.apiFunction
    );

    // Add routes
    this.httpApi.addRoutes({
      path: '/{proxy+}',
      methods: [apigatewayv2.HttpMethod.ANY],
      integration: lambdaIntegration,
    });

    this.httpApi.addRoutes({
      path: '/',
      methods: [apigatewayv2.HttpMethod.ANY],
      integration: lambdaIntegration,
    });

    this.apiUrl = this.httpApi.url!;

    // Create Lambda function for static asset serving (optional)
    const staticAssetsFunction = new lambda.Function(this, 'StaticAssetsFunction', {
      functionName: `${appName}-static-assets`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
exports.handler = async (event) => {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/html',
    },
    body: '<html><body><h1>Static Assets</h1></body></html>',
  };
};
      `),
      role: executionRole,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
    });

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.apiUrl,
      description: 'HTTP API URL',
      exportName: `${appName}-api-url`,
    });

    new cdk.CfnOutput(this, 'ApiFunctionName', {
      value: this.apiFunction.functionName,
      description: 'Lambda function name',
      exportName: `${appName}-function-name`,
    });

    new cdk.CfnOutput(this, 'ApiFunctionArn', {
      value: this.apiFunction.functionArn,
      description: 'Lambda function ARN',
      exportName: `${appName}-function-arn`,
    });

    new cdk.CfnOutput(this, 'ApiId', {
      value: this.httpApi.httpApiId,
      description: 'HTTP API ID',
      exportName: `${appName}-http-api-id`,
    });
  }
}

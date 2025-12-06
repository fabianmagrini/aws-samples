# AWS CDK Infrastructure for Customer Onboarding Application

This directory contains AWS CDK infrastructure code to deploy the Customer Onboarding Self-Service Agent application with AWS AgentCore integration.

## Architecture Overview

The CDK application creates the following AWS resources:

```
┌─────────────────────┐
│   IAM Stack         │
│ • Lambda Role       │
│ • ECS Roles         │
│ • Amplify Role      │
│ • Bedrock Policy    │
│ • AgentCore Policy  │
└─────────────────────┘
         │
         ├──────────────────────────────┐
         │                              │
┌────────▼──────────┐        ┌─────────▼──────────┐
│ Bedrock Agent     │        │ Monitoring Stack   │
│ • Agent           │        │ • Log Groups       │
│ • Agent Alias     │        │ • Alarms           │
│ • Prepare Lambda  │        │ • Dashboard        │
└───────────────────┘        │ • SNS Topic        │
         │                   └────────────────────┘
         │
    ┌────▼─────┐
    │Deployment│
    │  Stack   │
    └────┬─────┘
         │
    ┌────┴──────────────────────┐
    │                           │
┌───▼──────────┐      ┌────────▼─────────┐
│ Lambda       │      │ Amplify          │
│ • Function   │      │ • App            │
│ • Layer      │      │ • Branch         │
│ • HTTP API   │      │ • Auto-deploy    │
└──────────────┘      └──────────────────┘
```

## Prerequisites

1. **AWS CLI** configured with appropriate credentials
   ```bash
   aws configure
   ```

2. **Node.js 18+** and npm installed
   ```bash
   node --version
   npm --version
   ```

3. **AWS CDK CLI** installed globally
   ```bash
   npm install -g aws-cdk
   ```

4. **Bedrock Model Access**
   - Navigate to AWS Console > Bedrock > Model access
   - Request access to Anthropic Claude 3 Sonnet

5. **Bootstrap CDK** (first time only)
   ```bash
   cdk bootstrap aws://ACCOUNT-ID/REGION
   ```

## Quick Start

### 1. Install Dependencies

```bash
cd infra
npm install
```

### 2. Configure Environment

Create a `.env` file in the `infra` directory:

```bash
# Required
APP_NAME=customer-onboarding
CDK_DEFAULT_REGION=us-east-1
CDK_DEFAULT_ACCOUNT=your-account-id

# Choose deployment type: lambda or amplify
DEPLOYMENT_TYPE=lambda

# Optional - Bedrock configuration
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0

# Optional - For monitoring alerts
ALERT_EMAIL=your-email@example.com

# Optional - For Amplify deployment
GITHUB_REPOSITORY=https://github.com/your-username/your-repo
GITHUB_TOKEN=your-github-token-secret-name
```

### 3. Build the Application

Before deploying, build your Next.js application:

```bash
# Go to project root
cd ..
npm run build
cd infra
```

### 4. Synthesize CloudFormation Templates

```bash
npm run synth
```

This generates CloudFormation templates in the `cdk.out` directory.

### 5. Deploy All Stacks

```bash
npm run deploy
```

Or deploy stacks individually:

```bash
# Deploy IAM resources first
npm run deploy:iam

# Deploy Bedrock Agent
npm run deploy:agent

# Deploy monitoring
npm run deploy:monitoring

# Deploy Lambda-based application
npm run deploy:lambda

# OR deploy Amplify-based application
npm run deploy:amplify
```

## Stack Details

### IAM Stack (`iam-stack.ts`)

Creates IAM roles and policies:

- **Lambda Execution Role**: For Lambda functions
  - Bedrock model invocation
  - AgentCore access
  - CloudWatch logging

- **ECS Task Roles**: For Fargate deployment
  - Task execution role
  - Task role with Bedrock/AgentCore permissions

- **Amplify Role**: For Amplify hosting
  - Bedrock access
  - AgentCore access

### Bedrock Agent Stack (`bedrock-agent-stack.ts`)

Creates Bedrock Agent resources:

- **Agent**: AI assistant for customer onboarding
- **Agent Alias**: Production alias for stable endpoint
- **Prepare Function**: Custom resource to prepare agent

Configuration options:
- `modelId`: Foundation model to use
- `agentInstruction`: Custom instructions for the agent

### Monitoring Stack (`monitoring-stack.ts`)

Creates monitoring resources:

- **Log Groups**:
  - `/aws/{appName}/application`
  - `/aws/{appName}/agent`
  - `/aws/{appName}/api`
  - `/aws/lambda/{appName}-api`
  - `/ecs/{appName}`

- **CloudWatch Alarms** (if email provided):
  - Lambda errors
  - High duration
  - Throttling

- **CloudWatch Dashboard**: Visual monitoring

- **SNS Topic**: Alert notifications

### Lambda Deployment Stack (`lambda-deployment-stack.ts`)

Creates serverless deployment:

- **Lambda Function**: Next.js application handler
- **Lambda Layer**: Node.js dependencies
- **HTTP API**: API Gateway v2 for routing
- **CORS Configuration**: For frontend access

Features:
- Auto-scaling
- Pay-per-request pricing
- 30-second timeout
- 1024 MB memory
- X-Ray tracing enabled

### Amplify Deployment Stack (`amplify-deployment-stack.ts`)

Creates managed hosting:

- **Amplify App**: Managed Next.js hosting
- **Auto-deployment**: From GitHub
- **Build Configuration**: Optimized for Next.js
- **Environment Variables**: Injected at build time

Features:
- Automatic deployments
- Built-in CDN
- PR previews
- SSL certificates

## Deployment Options

### Option 1: Lambda Deployment (Default)

Best for:
- Variable workloads
- Cost optimization
- Serverless architecture

```bash
export DEPLOYMENT_TYPE=lambda
npm run deploy:lambda
```

Outputs:
- API URL: `https://xxxxx.execute-api.region.amazonaws.com`
- Function ARN
- API Gateway ID

### Option 2: Amplify Deployment

Best for:
- CI/CD integration
- Managed hosting
- Automatic deployments

```bash
export DEPLOYMENT_TYPE=amplify
export GITHUB_REPOSITORY=https://github.com/user/repo
export GITHUB_TOKEN=my-secret-name
npm run deploy:amplify
```

Outputs:
- Amplify URL: `https://main.xxxxx.amplifyapp.com`
- Console URL
- App ID

## Environment Variables

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| `APP_NAME` | Application name | `customer-onboarding` |
| `CDK_DEFAULT_REGION` | AWS region | `us-east-1` |
| `CDK_DEFAULT_ACCOUNT` | AWS account ID | `123456789012` |

### Optional

| Variable | Description | Default |
|----------|-------------|---------|
| `DEPLOYMENT_TYPE` | Deployment method | `lambda` |
| `BEDROCK_MODEL_ID` | Bedrock model ID | `anthropic.claude-3-sonnet-20240229-v1:0` |
| `ALERT_EMAIL` | Email for alarms | None |
| `GITHUB_REPOSITORY` | GitHub repo URL | None (required for Amplify) |
| `GITHUB_TOKEN` | GitHub token secret name | None (required for Amplify) |

## Using CDK Context

You can also pass parameters via CDK context:

```bash
cdk deploy \
  -c appName=my-onboarding-app \
  -c deploymentType=lambda \
  -c alertEmail=alerts@example.com \
  -c environment=production
```

## Useful Commands

```bash
# Synthesize CloudFormation templates
npm run synth

# Show differences with deployed stack
npm run diff

# Deploy all stacks
npm run deploy

# Deploy specific stack
cdk deploy customer-onboarding-iam-stack

# List all stacks
cdk list

# View stack outputs
aws cloudformation describe-stacks \
  --stack-name customer-onboarding-lambda-stack \
  --query 'Stacks[0].Outputs'

# View logs
aws logs tail /aws/lambda/customer-onboarding-api --follow

# Destroy all resources
npm run destroy
```

## Testing the Deployment

### Test Bedrock Agent

```bash
# Get agent ID from stack outputs
export AGENT_ID=$(aws cloudformation describe-stacks \
  --stack-name customer-onboarding-agent-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`AgentId`].OutputValue' \
  --output text)

export AGENT_ALIAS_ID=$(aws cloudformation describe-stacks \
  --stack-name customer-onboarding-agent-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`AgentAliasId`].OutputValue' \
  --output text)

# Test agent invocation
aws bedrock-agent-runtime invoke-agent \
  --agent-id $AGENT_ID \
  --agent-alias-id $AGENT_ALIAS_ID \
  --session-id test-session-1 \
  --input-text "Hello, I need help with onboarding" \
  response.json

cat response.json
```

### Test API Endpoint (Lambda)

```bash
# Get API URL
export API_URL=$(aws cloudformation describe-stacks \
  --stack-name customer-onboarding-lambda-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' \
  --output text)

# Test endpoint
curl $API_URL

# Test API route
curl $API_URL/api/health
```

### Test Amplify Deployment

```bash
# Get Amplify URL
export AMPLIFY_URL=$(aws cloudformation describe-stacks \
  --stack-name customer-onboarding-amplify-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`AmplifyAppUrl`].OutputValue' \
  --output text)

# Open in browser
open $AMPLIFY_URL
```

## Monitoring

### View CloudWatch Dashboard

```bash
# Get dashboard URL from outputs
aws cloudformation describe-stacks \
  --stack-name customer-onboarding-monitoring-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`DashboardUrl`].OutputValue' \
  --output text
```

### View Logs

```bash
# Application logs
aws logs tail /aws/customer-onboarding/application --follow

# Agent logs
aws logs tail /aws/customer-onboarding/agent --follow

# Lambda logs
aws logs tail /aws/lambda/customer-onboarding-api --follow
```

### Check Alarms

```bash
# List alarms
aws cloudwatch describe-alarms \
  --alarm-name-prefix customer-onboarding

# Get alarm state
aws cloudwatch describe-alarms \
  --alarm-names customer-onboarding-lambda-errors
```

## Cost Estimation

### Lambda Deployment

- **Lambda**: ~$0.20 per 1M requests + compute time
- **API Gateway**: ~$1.00 per 1M requests
- **Bedrock**: ~$3.00 per 1M input tokens, ~$15.00 per 1M output tokens
- **CloudWatch**: ~$0.50/GB ingested

**Estimated monthly cost** (10K requests/month): ~$5-20

### Amplify Deployment

- **Amplify Hosting**: ~$0.15 per build minute + ~$0.15/GB served
- **Bedrock**: Same as above
- **CloudWatch**: Same as above

**Estimated monthly cost** (10K requests/month): ~$10-30

## Security Best Practices

1. **Use Secrets Manager** for sensitive data:
   ```bash
   aws secretsmanager create-secret \
     --name customer-onboarding/github-token \
     --secret-string "your-token"
   ```

2. **Enable CloudTrail** for audit logging

3. **Use VPC** for Lambda (optional):
   - Modify `lambda-deployment-stack.ts`
   - Add VPC configuration

4. **Enable WAF** for API Gateway (optional):
   - Add WAF Web ACL
   - Configure rate limiting

5. **Use IAM roles** instead of access keys

## Troubleshooting

### CDK Bootstrap Error

```bash
# Bootstrap the environment
cdk bootstrap aws://ACCOUNT-ID/REGION
```

### Bedrock Access Denied

- Ensure Bedrock model access is enabled in AWS Console
- Check IAM permissions for Bedrock

### Agent Preparation Timeout

- Agent preparation can take 5-10 minutes
- Check Lambda logs: `/aws/lambda/customer-onboarding-agent-stack-PrepareAgentFunction*`

### Lambda Cold Starts

- Consider using Provisioned Concurrency
- Optimize function package size

### Build Failures

```bash
# Clear CDK cache
rm -rf cdk.out

# Rebuild
npm run build
npm run synth
```

## Cleanup

To remove all resources:

```bash
# Destroy all stacks
npm run destroy

# Or destroy individually (in reverse order)
cdk destroy customer-onboarding-lambda-stack
cdk destroy customer-onboarding-amplify-stack
cdk destroy customer-onboarding-monitoring-stack
cdk destroy customer-onboarding-agent-stack
cdk destroy customer-onboarding-iam-stack
```

**Note**: Some resources may have retention policies and require manual deletion.

## Advanced Configuration

### Custom Domain

Add to Lambda deployment stack:

```typescript
const domainName = new apigatewayv2.DomainName(this, 'CustomDomain', {
  domainName: 'onboarding.example.com',
  certificate: certificate,
});
```

### VPC Configuration

Add to Lambda function:

```typescript
vpc: vpc,
vpcSubnets: {
  subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
},
```

### Auto Scaling

Lambda auto-scales automatically. For Amplify, configure in AWS Console.

## Support

For issues:
- CDK Documentation: https://docs.aws.amazon.com/cdk/
- AWS Bedrock: https://docs.aws.amazon.com/bedrock/
- Project Issues: Check project README.md

## License

See main project LICENSE file.

# AWS Deployment Guide - Customer Onboarding Application

This guide walks through deploying the Customer Onboarding Self-Service Agent application using AWS CLI commands.

## Prerequisites

- AWS CLI installed and configured (`aws configure`)
- Node.js 18+ installed
- Valid AWS account with appropriate permissions
- Project built locally (`npm run build`)

## Table of Contents

1. [Environment Variables Setup](#1-environment-variables-setup)
2. [IAM Roles and Policies](#2-iam-roles-and-policies)
3. [AWS Bedrock Configuration](#3-aws-bedrock-configuration)
4. [AWS AgentCore Setup](#4-aws-agentcore-setup)
5. [Deployment Options](#5-deployment-options)
6. [Monitoring and Logging](#6-monitoring-and-logging)
7. [Verification and Testing](#7-verification-and-testing)

---

## 1. Environment Variables Setup

First, set up environment variables for your deployment:

```bash
# Set your AWS region
export AWS_REGION=us-east-1
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export APP_NAME=customer-onboarding
export ENVIRONMENT=production

echo "AWS Account ID: $AWS_ACCOUNT_ID"
echo "Region: $AWS_REGION"
```

---

## 2. IAM Roles and Policies

### Create IAM Policy for Bedrock Access

```bash
# Create Bedrock access policy
cat > bedrock-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream"
      ],
      "Resource": [
        "arn:aws:bedrock:${AWS_REGION}::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0",
        "arn:aws:bedrock:${AWS_REGION}::foundation-model/anthropic.claude-*"
      ]
    }
  ]
}
EOF

aws iam create-policy \
  --policy-name ${APP_NAME}-bedrock-policy \
  --policy-document file://bedrock-policy.json \
  --description "Bedrock access for customer onboarding app"
```

### Create IAM Policy for AgentCore

```bash
# Create AgentCore access policy
cat > agentcore-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock-agent:InvokeAgent",
        "bedrock-agent:GetAgent",
        "bedrock-agent:ListAgents",
        "bedrock-agent-runtime:InvokeAgent",
        "bedrock-agent-runtime:Retrieve"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:${AWS_REGION}:${AWS_ACCOUNT_ID}:log-group:/aws/${APP_NAME}/*"
    }
  ]
}
EOF

aws iam create-policy \
  --policy-name ${APP_NAME}-agentcore-policy \
  --policy-document file://agentcore-policy.json \
  --description "AgentCore access for customer onboarding app"
```

### Create Lambda Execution Role (if using Lambda deployment)

```bash
# Create trust policy for Lambda
cat > lambda-trust-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

# Create the role
aws iam create-role \
  --role-name ${APP_NAME}-lambda-role \
  --assume-role-policy-document file://lambda-trust-policy.json \
  --description "Execution role for customer onboarding Lambda functions"

# Attach policies to the role
aws iam attach-role-policy \
  --role-name ${APP_NAME}-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

aws iam attach-role-policy \
  --role-name ${APP_NAME}-lambda-role \
  --policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/${APP_NAME}-bedrock-policy

aws iam attach-role-policy \
  --role-name ${APP_NAME}-lambda-role \
  --policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/${APP_NAME}-agentcore-policy
```

---

## 3. AWS Bedrock Configuration

### Enable Bedrock Model Access

```bash
# Note: Model access must be requested through the AWS Console
# Navigate to: AWS Console > Bedrock > Model access > Request model access
# Select: Anthropic Claude 3 Sonnet

# Verify model access
aws bedrock list-foundation-models \
  --region ${AWS_REGION} \
  --by-provider anthropic \
  --query 'modelSummaries[?modelId==`anthropic.claude-3-sonnet-20240229-v1:0`]'

# Test Bedrock access
aws bedrock-runtime invoke-model \
  --region ${AWS_REGION} \
  --model-id anthropic.claude-3-sonnet-20240229-v1:0 \
  --body '{"anthropic_version":"bedrock-2023-05-31","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}' \
  --cli-binary-format raw-in-base64-out \
  /dev/stdout
```

---

## 4. AWS AgentCore Setup

**Note**: AWS AgentCore is a preview feature. Setup may vary based on your access level.

### Create AgentCore Agent

```bash
# Create agent configuration
cat > agent-config.json <<EOF
{
  "agentName": "${APP_NAME}-agent",
  "agentResourceRoleArn": "arn:aws:iam::${AWS_ACCOUNT_ID}:role/${APP_NAME}-lambda-role",
  "foundationModel": "anthropic.claude-3-sonnet-20240229-v1:0",
  "instruction": "You are a helpful customer onboarding assistant. Help customers complete their onboarding process, answer questions about the service, and guide them through setup steps.",
  "description": "Customer onboarding self-service agent"
}
EOF

# Create the agent
aws bedrock-agent create-agent \
  --region ${AWS_REGION} \
  --cli-input-json file://agent-config.json

# Get the agent ID (save this for later)
export AGENT_ID=$(aws bedrock-agent list-agents \
  --region ${AWS_REGION} \
  --query "agentSummaries[?agentName=='${APP_NAME}-agent'].agentId" \
  --output text)

echo "Agent ID: $AGENT_ID"
```

### Create Agent Alias

```bash
# Prepare the agent
aws bedrock-agent prepare-agent \
  --region ${AWS_REGION} \
  --agent-id ${AGENT_ID}

# Wait for agent to be prepared
sleep 30

# Create agent alias
aws bedrock-agent create-agent-alias \
  --region ${AWS_REGION} \
  --agent-id ${AGENT_ID} \
  --agent-alias-name production \
  --description "Production alias for customer onboarding agent"

# Get alias ID
export AGENT_ALIAS_ID=$(aws bedrock-agent list-agent-aliases \
  --region ${AWS_REGION} \
  --agent-id ${AGENT_ID} \
  --query "agentAliasSummaries[?agentAliasName=='production'].agentAliasId" \
  --output text)

echo "Agent Alias ID: $AGENT_ALIAS_ID"
```

---

## 5. Deployment Options

Choose one of the following deployment methods:

### Option A: AWS Amplify Hosting (Recommended for Next.js)

```bash
# Install Amplify CLI
npm install -g @aws-amplify/cli

# Initialize Amplify app
aws amplify create-app \
  --name ${APP_NAME} \
  --repository https://github.com/your-username/your-repo \
  --platform WEB \
  --environment-variables \
    AWS_REGION=${AWS_REGION} \
    BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0

# Get App ID
export AMPLIFY_APP_ID=$(aws amplify list-apps \
  --query "apps[?name=='${APP_NAME}'].appId" \
  --output text)

# Create branch
aws amplify create-branch \
  --app-id ${AMPLIFY_APP_ID} \
  --branch-name main \
  --enable-auto-build

# Add environment variables
aws amplify update-app \
  --app-id ${AMPLIFY_APP_ID} \
  --environment-variables \
    AWS_REGION=${AWS_REGION},\
    BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0,\
    AGENTCORE_AGENT_ID=${AGENT_ID},\
    AGENTCORE_AGENT_ALIAS_ID=${AGENT_ALIAS_ID}

echo "Amplify App URL: https://main.${AMPLIFY_APP_ID}.amplifyapp.com"
```

### Option B: Lambda + API Gateway

#### Create Lambda Layer for Dependencies

```bash
# Create layer directory
mkdir -p lambda-layer/nodejs
cd lambda-layer/nodejs

# Copy package.json and install production dependencies
cp ../../package.json .
npm install --production

cd ../..

# Zip the layer
cd lambda-layer
zip -r layer.zip nodejs
cd ..

# Create Lambda layer
aws lambda publish-layer-version \
  --layer-name ${APP_NAME}-dependencies \
  --zip-file fileb://lambda-layer/layer.zip \
  --compatible-runtimes nodejs18.x nodejs20.x \
  --region ${AWS_REGION}

export LAYER_ARN=$(aws lambda list-layer-versions \
  --layer-name ${APP_NAME}-dependencies \
  --region ${AWS_REGION} \
  --query 'LayerVersions[0].LayerVersionArn' \
  --output text)

echo "Layer ARN: $LAYER_ARN"
```

#### Package and Deploy Lambda Functions

```bash
# Build the Next.js app
npm run build

# Create standalone deployment package
cd .next/standalone
zip -r ../../function.zip .
cd ../..

# Create Lambda function
aws lambda create-function \
  --function-name ${APP_NAME}-api \
  --runtime nodejs20.x \
  --role arn:aws:iam::${AWS_ACCOUNT_ID}:role/${APP_NAME}-lambda-role \
  --handler index.handler \
  --zip-file fileb://function.zip \
  --timeout 30 \
  --memory-size 1024 \
  --environment Variables="{
    AWS_REGION=${AWS_REGION},
    BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0,
    AGENTCORE_AGENT_ID=${AGENT_ID},
    AGENTCORE_AGENT_ALIAS_ID=${AGENT_ALIAS_ID}
  }" \
  --layers ${LAYER_ARN} \
  --region ${AWS_REGION}

# Get Lambda function ARN
export LAMBDA_ARN=$(aws lambda get-function \
  --function-name ${APP_NAME}-api \
  --region ${AWS_REGION} \
  --query 'Configuration.FunctionArn' \
  --output text)

echo "Lambda ARN: $LAMBDA_ARN"
```

#### Create API Gateway

```bash
# Create HTTP API
aws apigatewayv2 create-api \
  --name ${APP_NAME}-api \
  --protocol-type HTTP \
  --target ${LAMBDA_ARN} \
  --region ${AWS_REGION}

# Get API ID
export API_ID=$(aws apigatewayv2 get-apis \
  --region ${AWS_REGION} \
  --query "Items[?Name=='${APP_NAME}-api'].ApiId" \
  --output text)

# Grant API Gateway permission to invoke Lambda
aws lambda add-permission \
  --function-name ${APP_NAME}-api \
  --statement-id apigateway-invoke \
  --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:${AWS_REGION}:${AWS_ACCOUNT_ID}:${API_ID}/*/*" \
  --region ${AWS_REGION}

# Get API endpoint
export API_ENDPOINT=$(aws apigatewayv2 get-apis \
  --region ${AWS_REGION} \
  --query "Items[?Name=='${APP_NAME}-api'].ApiEndpoint" \
  --output text)

echo "API Endpoint: ${API_ENDPOINT}"
```

### Option C: ECS Fargate

```bash
# Create ECR repository
aws ecr create-repository \
  --repository-name ${APP_NAME} \
  --region ${AWS_REGION}

export ECR_REPO=$(aws ecr describe-repositories \
  --repository-names ${APP_NAME} \
  --region ${AWS_REGION} \
  --query 'repositories[0].repositoryUri' \
  --output text)

# Get ECR login
aws ecr get-login-password --region ${AWS_REGION} | \
  docker login --username AWS --password-stdin ${ECR_REPO}

# Build and push Docker image
cat > Dockerfile <<EOF
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]
EOF

docker build -t ${APP_NAME} .
docker tag ${APP_NAME}:latest ${ECR_REPO}:latest
docker push ${ECR_REPO}:latest

# Create ECS cluster
aws ecs create-cluster \
  --cluster-name ${APP_NAME}-cluster \
  --region ${AWS_REGION}

# Create task definition
cat > task-definition.json <<EOF
{
  "family": "${APP_NAME}",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "executionRoleArn": "arn:aws:iam::${AWS_ACCOUNT_ID}:role/${APP_NAME}-lambda-role",
  "taskRoleArn": "arn:aws:iam::${AWS_ACCOUNT_ID}:role/${APP_NAME}-lambda-role",
  "containerDefinitions": [
    {
      "name": "${APP_NAME}",
      "image": "${ECR_REPO}:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {"name": "AWS_REGION", "value": "${AWS_REGION}"},
        {"name": "BEDROCK_MODEL_ID", "value": "anthropic.claude-3-sonnet-20240229-v1:0"},
        {"name": "AGENTCORE_AGENT_ID", "value": "${AGENT_ID}"},
        {"name": "AGENTCORE_AGENT_ALIAS_ID", "value": "${AGENT_ALIAS_ID}"}
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/${APP_NAME}",
          "awslogs-region": "${AWS_REGION}",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
EOF

# Create log group
aws logs create-log-group \
  --log-group-name /ecs/${APP_NAME} \
  --region ${AWS_REGION}

# Register task definition
aws ecs register-task-definition \
  --cli-input-json file://task-definition.json \
  --region ${AWS_REGION}

echo "ECS task definition registered. Continue with VPC and service setup in AWS Console."
```

---

## 6. Monitoring and Logging

### Create CloudWatch Log Groups

```bash
# Create log group for application logs
aws logs create-log-group \
  --log-group-name /aws/${APP_NAME}/application \
  --region ${AWS_REGION}

# Set retention policy (30 days)
aws logs put-retention-policy \
  --log-group-name /aws/${APP_NAME}/application \
  --retention-in-days 30 \
  --region ${AWS_REGION}

# Create log group for agent logs
aws logs create-log-group \
  --log-group-name /aws/${APP_NAME}/agent \
  --region ${AWS_REGION}

aws logs put-retention-policy \
  --log-group-name /aws/${APP_NAME}/agent \
  --retention-in-days 30 \
  --region ${AWS_REGION}
```

### Create CloudWatch Alarms

```bash
# Create alarm for Lambda errors (if using Lambda)
aws cloudwatch put-metric-alarm \
  --alarm-name ${APP_NAME}-lambda-errors \
  --alarm-description "Alert on Lambda function errors" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --dimensions Name=FunctionName,Value=${APP_NAME}-api \
  --region ${AWS_REGION}

# Create alarm for high invocation duration
aws cloudwatch put-metric-alarm \
  --alarm-name ${APP_NAME}-lambda-duration \
  --alarm-description "Alert on high Lambda duration" \
  --metric-name Duration \
  --namespace AWS/Lambda \
  --statistic Average \
  --period 300 \
  --threshold 10000 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --dimensions Name=FunctionName,Value=${APP_NAME}-api \
  --region ${AWS_REGION}
```

---

## 7. Verification and Testing

### Test Bedrock Integration

```bash
# Test Bedrock model invocation
aws bedrock-runtime invoke-model \
  --region ${AWS_REGION} \
  --model-id anthropic.claude-3-sonnet-20240229-v1:0 \
  --body '{"anthropic_version":"bedrock-2023-05-31","max_tokens":200,"messages":[{"role":"user","content":"What is AWS AgentCore?"}]}' \
  --cli-binary-format raw-in-base64-out \
  response.json

cat response.json | jq '.content[0].text'
```

### Test Agent Invocation

```bash
# Test AgentCore agent
aws bedrock-agent-runtime invoke-agent \
  --region ${AWS_REGION} \
  --agent-id ${AGENT_ID} \
  --agent-alias-id ${AGENT_ALIAS_ID} \
  --session-id test-session-1 \
  --input-text "Hello, I need help with onboarding" \
  agent-response.json

cat agent-response.json
```

### View Logs

```bash
# View Lambda logs (if using Lambda)
aws logs tail /aws/lambda/${APP_NAME}-api \
  --follow \
  --region ${AWS_REGION}

# View application logs
aws logs tail /aws/${APP_NAME}/application \
  --follow \
  --region ${AWS_REGION}
```

---

## Cleanup (Optional)

To remove all resources:

```bash
# Delete API Gateway
aws apigatewayv2 delete-api --api-id ${API_ID} --region ${AWS_REGION}

# Delete Lambda function
aws lambda delete-function --function-name ${APP_NAME}-api --region ${AWS_REGION}

# Delete Lambda layer
aws lambda delete-layer-version \
  --layer-name ${APP_NAME}-dependencies \
  --version-number 1 \
  --region ${AWS_REGION}

# Delete agent
aws bedrock-agent delete-agent --agent-id ${AGENT_ID} --region ${AWS_REGION}

# Delete IAM role and policies
aws iam detach-role-policy \
  --role-name ${APP_NAME}-lambda-role \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

aws iam detach-role-policy \
  --role-name ${APP_NAME}-lambda-role \
  --policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/${APP_NAME}-bedrock-policy

aws iam detach-role-policy \
  --role-name ${APP_NAME}-lambda-role \
  --policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/${APP_NAME}-agentcore-policy

aws iam delete-role --role-name ${APP_NAME}-lambda-role

aws iam delete-policy --policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/${APP_NAME}-bedrock-policy
aws iam delete-policy --policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/${APP_NAME}-agentcore-policy

# Delete log groups
aws logs delete-log-group --log-group-name /aws/${APP_NAME}/application --region ${AWS_REGION}
aws logs delete-log-group --log-group-name /aws/${APP_NAME}/agent --region ${AWS_REGION}
```

---

## Environment Configuration

After deployment, create a `.env.production` file or configure environment variables:

```bash
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
AGENTCORE_AGENT_ID=<your-agent-id>
AGENTCORE_AGENT_ALIAS_ID=<your-agent-alias-id>
NEXT_PUBLIC_API_URL=<your-api-endpoint>
```

---

## Troubleshooting

### Check IAM Permissions
```bash
aws iam get-role --role-name ${APP_NAME}-lambda-role
aws iam list-attached-role-policies --role-name ${APP_NAME}-lambda-role
```

### Check Bedrock Model Access
```bash
aws bedrock list-foundation-models --region ${AWS_REGION} --by-provider anthropic
```

### Check Agent Status
```bash
aws bedrock-agent get-agent --agent-id ${AGENT_ID} --region ${AWS_REGION}
```

### View CloudWatch Logs
```bash
aws logs describe-log-groups --region ${AWS_REGION}
aws logs tail /aws/lambda/${APP_NAME}-api --region ${AWS_REGION}
```

---

## Next Steps

1. Configure custom domain (Route 53 + CloudFront)
2. Set up CI/CD pipeline (GitHub Actions or AWS CodePipeline)
3. Implement AWS Secrets Manager for sensitive credentials
4. Add AWS WAF for additional security
5. Configure backup and disaster recovery
6. Set up performance monitoring with X-Ray

---

## Support

For issues with:
- AWS services: Check AWS documentation or AWS Support
- AgentCore: Check AWS Bedrock Agent documentation
- Application code: Check project README.md

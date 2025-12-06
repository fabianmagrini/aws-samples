# Deployment Guide - Customer Onboarding Application

This guide provides quick links and instructions for deploying the Customer Onboarding Self-Service Agent application to AWS.

## Choose Your Deployment Method

### Option 1: AWS CDK (Recommended)

**Best for**: Production deployments, infrastructure as code, version control

**Advantages**:
- Infrastructure as code
- Easy to version control
- Reproducible deployments
- Automatic rollback on errors
- Modular and reusable

**Get Started**:
```bash
cd infra
npm install
npm run deploy
```

**Full Documentation**: [infra/README.md](../infra/README.md)

---

### Option 2: AWS CLI Commands

**Best for**: Learning, manual setup, one-off deployments

**Advantages**:
- Step-by-step control
- Educational
- No additional tools needed
- Direct AWS interaction

**Full Documentation**: [cli-deployment.md](./cli-deployment.md)

---

## Quick Comparison

| Feature | AWS CDK | AWS CLI |
|---------|---------|---------|
| Setup Time | Fast (after initial setup) | Moderate |
| Learning Curve | Moderate | Easy |
| Repeatability | Excellent | Manual |
| Version Control | Yes | Scripts only |
| Rollback | Automatic | Manual |
| Best For | Production | Learning/Testing |

## Prerequisites (Both Methods)

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured
3. **Node.js 18+** installed
4. **Bedrock Model Access** enabled for Claude 3 Sonnet

## Deployment Architecture

Both methods deploy the same architecture:

```
┌─────────────────────────────────────────┐
│           IAM Roles & Policies          │
│  • Lambda Execution Role                │
│  • Bedrock Access Policy                │
│  • AgentCore Access Policy              │
└────────────┬────────────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
┌───▼──────────┐  ┌──▼────────────────┐
│ Bedrock      │  │ Monitoring        │
│ • Agent      │  │ • CloudWatch Logs │
│ • Alias      │  │ • Alarms          │
└──────────────┘  │ • Dashboard       │
                  └───────────────────┘
             │
    ┌────────┴────────┐
    │                 │
┌───▼──────────┐  ┌──▼────────────┐
│ Lambda       │  │ Amplify       │
│ • Function   │  │ • Hosting     │
│ • HTTP API   │  │ • Auto-deploy │
└──────────────┘  └───────────────┘
```

## Quick Start: CDK Deployment

```bash
# 1. Navigate to infrastructure directory
cd infra

# 2. Install dependencies
npm install

# 3. Configure environment
cat > .env <<EOF
APP_NAME=customer-onboarding
CDK_DEFAULT_REGION=us-east-1
DEPLOYMENT_TYPE=lambda
ALERT_EMAIL=your-email@example.com
EOF

# 4. Build the application
cd ..
npm run build
cd infra

# 5. Bootstrap CDK (first time only)
cdk bootstrap

# 6. Deploy
npm run deploy
```

## Quick Start: CLI Deployment

```bash
# 1. Set environment variables
export AWS_REGION=us-east-1
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export APP_NAME=customer-onboarding

# 2. Follow the step-by-step guide
# See: AWS_DEPLOYMENT_GUIDE.md

# 3. Create IAM roles (Section 2)
# 4. Configure Bedrock (Section 3)
# 5. Setup AgentCore (Section 4)
# 6. Deploy application (Section 5)
```

## Deployment Options

### Lambda + API Gateway (Serverless)

**CDK**:
```bash
export DEPLOYMENT_TYPE=lambda
npm run deploy:lambda
```

**CLI**: See [cli-deployment.md](./cli-deployment.md) Section 5B

**Use Case**: Variable workload, cost-sensitive, serverless architecture

---

### AWS Amplify (Managed Hosting)

**CDK**:
```bash
export DEPLOYMENT_TYPE=amplify
export GITHUB_REPOSITORY=https://github.com/user/repo
npm run deploy:amplify
```

**CLI**: See [cli-deployment.md](./cli-deployment.md) Section 5A

**Use Case**: CI/CD integration, managed hosting, automatic deployments

---

## Post-Deployment

### Get Your Endpoints

**Lambda Deployment**:
```bash
# CDK
aws cloudformation describe-stacks \
  --stack-name customer-onboarding-lambda-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' \
  --output text

# CLI
echo $API_ENDPOINT
```

**Amplify Deployment**:
```bash
# CDK
aws cloudformation describe-stacks \
  --stack-name customer-onboarding-amplify-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`AmplifyAppUrl`].OutputValue' \
  --output text
```

### Test Your Deployment

```bash
# Get agent details
export AGENT_ID=<your-agent-id>
export AGENT_ALIAS_ID=<your-agent-alias-id>

# Test agent
aws bedrock-agent-runtime invoke-agent \
  --agent-id $AGENT_ID \
  --agent-alias-id $AGENT_ALIAS_ID \
  --session-id test-session-1 \
  --input-text "Hello, I need help with onboarding" \
  response.json

cat response.json
```

### View Logs

```bash
# Application logs
aws logs tail /aws/customer-onboarding/application --follow

# Agent logs
aws logs tail /aws/customer-onboarding/agent --follow

# Lambda logs (if Lambda deployment)
aws logs tail /aws/lambda/customer-onboarding-api --follow
```

## Monitoring

### CloudWatch Dashboard

```bash
# Open dashboard in browser
open "https://console.aws.amazon.com/cloudwatch/home?region=${AWS_REGION}#dashboards:name=customer-onboarding-monitoring"
```

### Check Alarms

```bash
aws cloudwatch describe-alarms --alarm-name-prefix customer-onboarding
```

## Cleanup

### CDK Deployment

```bash
cd infra
npm run destroy
```

### CLI Deployment

See [AWS_DEPLOYMENT_GUIDE.md](./AWS_DEPLOYMENT_GUIDE.md) - Cleanup section

## Cost Estimation

### Lambda Deployment
- **Monthly cost** (10K requests): ~$5-20
- Scales to zero when not in use

### Amplify Deployment
- **Monthly cost** (10K requests): ~$10-30
- Includes CDN and hosting

### Bedrock Charges (Both)
- **Input tokens**: ~$3.00 per 1M tokens
- **Output tokens**: ~$15.00 per 1M tokens

## Troubleshooting

### Common Issues

1. **Bedrock Access Denied**
   - Enable model access in AWS Console
   - Navigate to: Bedrock > Model access
   - Request access to Anthropic Claude 3 Sonnet

2. **CDK Bootstrap Required**
   ```bash
   cdk bootstrap aws://ACCOUNT-ID/REGION
   ```

3. **Build Errors**
   ```bash
   npm run build
   ```

4. **Permission Errors**
   - Check IAM policies
   - Ensure proper role assignments

## Documentation

- **CDK Deployment**: [infra/README.md](../infra/README.md)
- **CLI Deployment**: [cli-deployment.md](./cli-deployment.md)
- **Application README**: [README.md](../README.md)

## Support

For deployment issues:
- Check the troubleshooting sections in the respective guides
- Review AWS CloudWatch logs
- Consult AWS documentation

## Next Steps

After deployment:

1. Configure custom domain (optional)
2. Set up CI/CD pipeline
3. Configure Secrets Manager for credentials
4. Enable AWS WAF for security
5. Set up backup and disaster recovery
6. Configure performance monitoring with X-Ray

---

## Quick Reference

| Task | CDK Command | CLI Guide Section |
|------|-------------|-------------------|
| Deploy Everything | `npm run deploy` | Follow all sections |
| Deploy IAM | `npm run deploy:iam` | Section 2 |
| Deploy Agent | `npm run deploy:agent` | Section 4 |
| Deploy Lambda | `npm run deploy:lambda` | Section 5B |
| Deploy Amplify | `npm run deploy:amplify` | Section 5A |
| View Logs | `aws logs tail ...` | Section 7 |
| Cleanup | `npm run destroy` | Cleanup section |

---

Choose your preferred deployment method and follow the respective guide!

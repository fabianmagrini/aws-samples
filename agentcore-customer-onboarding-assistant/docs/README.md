# Documentation Index

Welcome to the Customer Onboarding Application documentation!

## Getting Started

New to the project? Start here:

1. **[Main README](../README.md)** - Project overview and local development
2. **[Deployment Overview](./deployment-overview.md)** - Choose your deployment method
3. Follow either the CDK or CLI deployment guide

## Deployment Guides

### AWS CDK (Recommended)
**[📖 Full CDK Deployment Guide](../infra/README.md)**

Infrastructure as code with automatic provisioning.

**Best for:**
- Production deployments
- Version-controlled infrastructure
- Repeatable deployments
- Team collaboration

**Quick start:**
```bash
cd infra
npm install
npm run deploy
```

---

### AWS CLI
**[📖 CLI Deployment Guide](./cli-deployment.md)**

Step-by-step manual deployment using AWS CLI commands.

**Best for:**
- Learning AWS services
- Understanding infrastructure
- One-off deployments
- Maximum control

**Quick start:**
```bash
export AWS_REGION=us-east-1
export APP_NAME=customer-onboarding
# Follow the guide...
```

---

## Comparison

| Feature | AWS CDK | AWS CLI |
|---------|---------|---------|
| **Setup Time** | Fast (after initial setup) | Moderate |
| **Learning Curve** | Moderate | Easy |
| **Repeatability** | Excellent | Manual |
| **Version Control** | Full infrastructure as code | Scripts only |
| **Rollback** | Automatic | Manual |
| **Best For** | Production | Learning/Testing |
| **Guide** | [infra/README.md](../infra/README.md) | [cli-deployment.md](./cli-deployment.md) |

## Architecture

Both deployment methods create the same infrastructure:

```
┌─────────────────────────────────────────┐
│           IAM Roles & Policies          │
│  • Lambda/ECS Execution Roles           │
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

## Prerequisites

Both deployment methods require:

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured
3. **Node.js 18+** installed
4. **Bedrock Model Access** enabled for Claude 3 Sonnet

**Enable Bedrock Access:**
1. Navigate to AWS Console > Bedrock > Model access
2. Request access to: Anthropic Claude 3 Sonnet

## Cost Estimation

### Lambda Deployment
- **Lambda**: ~$0.20 per 1M requests + compute time
- **API Gateway**: ~$1.00 per 1M requests
- **Bedrock**: ~$3.00 per 1M input tokens, ~$15.00 per 1M output tokens
- **CloudWatch**: ~$0.50/GB ingested

**Estimated monthly cost** (10K requests/month): **$5-20**

### Amplify Deployment
- **Amplify Hosting**: ~$0.15 per build minute + ~$0.15/GB served
- **Bedrock**: Same as above
- **CloudWatch**: Same as above

**Estimated monthly cost** (10K requests/month): **$10-30**

## Additional Resources

- **[Main Project README](../README.md)** - Application overview
- **[AWS CDK Guide](../infra/README.md)** - Infrastructure as code deployment
- **[CLI Guide](./cli-deployment.md)** - Manual AWS CLI deployment
- **[Deployment Overview](./deployment-overview.md)** - Detailed comparison

## Need Help?

- 📖 Check the [Troubleshooting](#troubleshooting) sections in each guide
- 💬 Open an issue on GitHub
- 🔗 Consult [AWS Bedrock Documentation](https://docs.aws.amazon.com/bedrock/)

## Troubleshooting

### Common Issues

**Bedrock Access Denied**
```bash
# Enable model access in AWS Console
# Bedrock > Model access > Request access to Claude 3 Sonnet
```

**CDK Bootstrap Required**
```bash
cdk bootstrap aws://ACCOUNT-ID/REGION
```

**Build Errors**
```bash
npm run build
```

For detailed troubleshooting, see the respective deployment guides.

---

**Ready to deploy?** Start with the [Deployment Overview](./deployment-overview.md)!

# Customer Onboarding Self-Service Agent with AWS AgentCore

A comprehensive customer onboarding application powered by AWS AgentCore, featuring automated self-service capabilities, intelligent knowledge base integration, and conversational AI assistance.

## Features

### 🤖 AWS AgentCore Integration
- **AgentCore Runtime**: Secure, scalable agent execution environment
- **AgentCore Gateway**: Unified tool access and API integration
- **AgentCore Memory**: Persistent customer context and preferences
- **AgentCore Evaluations**: Real-time performance monitoring with 13 built-in evaluators
- **Policy Enforcement**: Automated compliance checking with natural language boundaries

### 📋 Customer Onboarding Flow
- **Multi-step Process**: Guided onboarding with required and optional steps
- **Progress Tracking**: Real-time completion status and percentage tracking
- **Step Management**: Complete, skip, or revisit onboarding steps
- **Status Updates**: Automatic progression through onboarding stages

### 💬 Self-Service AI Assistant
- **Conversational Interface**: Natural language interaction with customers
- **Knowledge Base Integration**: Automated search and retrieval of relevant information
- **Context Awareness**: Maintains conversation history and customer preferences
- **Confidence Scoring**: Response quality assessment and feedback

### 📚 Knowledge Base Automation
- **Intelligent Search**: Relevance-scored content retrieval
- **Category Organization**: Structured content management
- **Auto-updating**: Dynamic content refresh and maintenance
- **Multi-format Support**: Text, documentation, and FAQ integration

## Technology Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS with custom component library
- **Backend**: Next.js API routes
- **AI/ML**: AWS Bedrock, Amazon AgentCore
- **Cloud**: AWS services (Lambda, IAM, etc.)
- **Components**: Custom UI components with shadcn/ui patterns

## Quick Links

- 📖 **[Deployment Overview](./docs/deployment-overview.md)** - Choose your deployment method
- 🚀 **[AWS CDK Deployment](./infra/README.md)** - Infrastructure as code (recommended)
- 📋 **[AWS CLI Deployment](./docs/cli-deployment.md)** - Manual step-by-step guide

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Routes    │    │   AWS Services  │
│                 │    │                 │    │                 │
│ • React UI      │◄──►│ • AgentCore API │◄──►│ • Bedrock       │
│ • Chat Interface│    │ • Knowledge API │    │ • AgentCore     │
│ • Progress View │    │ • Onboarding API│    │ • Lambda        │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Getting Started

### Prerequisites
- Node.js 18+ 
- AWS Account with AgentCore access
- AWS CLI configured

### Installation

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd agentcore-customer-onboarding
npm install
```

2. **Configure environment variables:**
```bash
cp .env.example .env.local
```

Edit `.env.local` with your AWS credentials and AgentCore endpoints:
```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
AGENTCORE_GATEWAY_ENDPOINT=your_gateway_endpoint
AGENTCORE_RUNTIME_ENDPOINT=your_runtime_endpoint
```

3. **Start the development server:**
```bash
npm run dev
```

Visit `http://localhost:3000` to see the application.

## Project Structure

```
src/
├── app/                    # Next.js app router
│   ├── api/               # API routes
│   │   ├── agentcore/     # AgentCore integration
│   │   ├── knowledge/     # Knowledge base API
│   │   └── onboarding/    # Onboarding management
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Main dashboard
├── components/            # React components
│   ├── chat/             # Chat interface components
│   ├── onboarding/       # Onboarding UI components
│   └── ui/               # Base UI components
├── lib/                  # Business logic
│   ├── agentcore.ts      # AgentCore service integration
│   ├── knowledge-base.ts # Knowledge management
│   ├── onboarding.ts     # Onboarding workflow
│   └── utils.ts          # Utility functions
└── types/                # TypeScript type definitions
```

## Key Components

### AgentCore Service (`src/lib/agentcore.ts`)
- Handles AI model invocation through AWS Bedrock
- Implements policy compliance checking
- Provides response evaluation and confidence scoring
- Manages customer memory and context

### Knowledge Base Service (`src/lib/knowledge-base.ts`)
- Automated content search and retrieval
- Relevance scoring algorithm
- Category-based organization
- CRUD operations for knowledge entries

### Onboarding Service (`src/lib/onboarding.ts`)
- Multi-step workflow management
- Progress tracking and status updates
- Step completion and validation
- Customer data management

## AWS AgentCore Features Utilized

### 1. AgentCore Runtime
- Handles variable workloads with low latency
- Supports both interactive and asynchronous operations
- Provides secure execution environment

### 2. AgentCore Gateway
- Transforms APIs into agent-ready tools
- Provides unified access across protocols
- Enables runtime tool discovery

### 3. AgentCore Memory
- Maintains customer interaction history
- Stores preferences and context
- Enables personalized experiences

### 4. AgentCore Evaluations
- Monitors response correctness and safety
- Tracks tool selection accuracy
- Provides performance analytics

### 5. Policy Enforcement
- Natural language boundary setting
- Automatic compliance checking
- Violation detection and prevention

## Usage Examples

### Starting Customer Onboarding
```typescript
const customerId = await onboardingService.createCustomer({
  email: 'customer@example.com',
  firstName: 'John',
  lastName: 'Doe',
  company: 'Example Corp'
});

await onboardingService.startOnboarding(customerId);
```

### Interacting with AI Assistant
```typescript
const response = await agentService.processMessage(
  "How do I set up my account?",
  conversationHistory,
  customerId
);
```

### Searching Knowledge Base
```typescript
const results = await knowledgeBaseService.searchEntries(
  "password requirements",
  "security"
);
```

## Deployment

Deploy to AWS using either method:

### Option 1: AWS CDK (Recommended)
Infrastructure as code with automatic provisioning:
```bash
cd infra
npm install
npm run deploy
```
📖 **[Full CDK Guide](./infra/README.md)**

### Option 2: AWS CLI
Step-by-step manual deployment:
```bash
# Follow the detailed CLI guide
```
📖 **[CLI Deployment Guide](./docs/cli-deployment.md)**

### Quick Comparison
| Method | Best For | Docs |
|--------|----------|------|
| **AWS CDK** | Production, IaC, repeatable deployments | [infra/README.md](./infra/README.md) |
| **AWS CLI** | Learning, manual control, one-off setups | [docs/cli-deployment.md](./docs/cli-deployment.md) |

📖 **[Deployment Overview](./docs/deployment-overview.md)** - Compare both methods

## Monitoring and Analytics

The application includes built-in monitoring through:
- AgentCore Evaluations for response quality
- Performance metrics and confidence scoring
- Error tracking and logging
- Customer interaction analytics

## Security Features

- **Policy Enforcement**: Automated boundary checking
- **Data Protection**: Secure handling of sensitive information
- **IAM Integration**: Role-based access control
- **Audit Logging**: Complete interaction tracking

## Contributing

1. Fork the repository
2. Create a feature branch
3. Implement changes with tests
4. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Documentation

### Deployment Guides
- 📖 [Deployment Overview](./docs/deployment-overview.md) - Compare deployment methods
- 🚀 [AWS CDK Deployment](./infra/README.md) - Infrastructure as code (recommended)
- 📋 [AWS CLI Deployment](./docs/cli-deployment.md) - Step-by-step manual guide

### Project Structure
```
happypath/
├── src/              # Application source code
├── infra/            # AWS CDK infrastructure
├── docs/             # Documentation
│   ├── deployment-overview.md
│   └── cli-deployment.md
├── .env.example      # Environment template
└── README.md         # This file
```

## Support

For support and questions:
- 📖 [Project Documentation](./docs/deployment-overview.md)
- 🔗 [AWS AgentCore Documentation](https://docs.aws.amazon.com/bedrock/)
- 🔗 [AWS Bedrock Documentation](https://docs.aws.amazon.com/bedrock/)
- 💬 Project Issues and Discussions
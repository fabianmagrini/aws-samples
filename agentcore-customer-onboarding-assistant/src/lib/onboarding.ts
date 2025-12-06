import { Customer, OnboardingStep, OnboardingStatus } from '@/types';

export class OnboardingService {
  private customers: Map<string, Customer> = new Map();
  private onboardingSteps: OnboardingStep[] = [
    {
      id: 'email_verification',
      title: 'Email Verification',
      description: 'Verify your email address to secure your account',
      status: 'pending',
      required: true,
      order: 1,
    },
    {
      id: 'profile_completion',
      title: 'Complete Profile',
      description: 'Fill in your personal and company information',
      status: 'pending',
      required: true,
      order: 2,
    },
    {
      id: 'security_setup',
      title: 'Security Setup',
      description: 'Set up two-factor authentication and security preferences',
      status: 'pending',
      required: true,
      order: 3,
    },
    {
      id: 'payment_method',
      title: 'Payment Method',
      description: 'Add a payment method for your subscription',
      status: 'pending',
      required: false,
      order: 4,
    },
    {
      id: 'preferences',
      title: 'Set Preferences',
      description: 'Configure your communication and notification preferences',
      status: 'pending',
      required: false,
      order: 5,
    },
    {
      id: 'api_setup',
      title: 'API Access',
      description: 'Generate API keys and configure integrations',
      status: 'pending',
      required: false,
      order: 6,
    },
  ];

  async createCustomer(customerData: Omit<Customer, 'id' | 'onboardingStatus' | 'createdAt'>): Promise<string> {
    const customerId = Math.random().toString(36).substr(2, 9);
    const customer: Customer = {
      ...customerData,
      id: customerId,
      onboardingStatus: 'not_started',
      createdAt: new Date(),
    };

    this.customers.set(customerId, customer);
    return customerId;
  }

  async getCustomer(customerId: string): Promise<Customer | null> {
    return this.customers.get(customerId) || null;
  }

  async updateCustomer(customerId: string, updates: Partial<Customer>): Promise<boolean> {
    const customer = this.customers.get(customerId);
    if (!customer) {
      return false;
    }

    const updatedCustomer = { ...customer, ...updates };
    this.customers.set(customerId, updatedCustomer);
    return true;
  }

  async getOnboardingSteps(customerId: string): Promise<OnboardingStep[]> {
    const customer = this.customers.get(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    return [...this.onboardingSteps].sort((a, b) => a.order - b.order);
  }

  async updateStepStatus(
    customerId: string, 
    stepId: string, 
    status: OnboardingStep['status']
  ): Promise<boolean> {
    const customer = this.customers.get(customerId);
    if (!customer) {
      return false;
    }

    const stepIndex = this.onboardingSteps.findIndex(step => step.id === stepId);
    if (stepIndex === -1) {
      return false;
    }

    this.onboardingSteps[stepIndex].status = status;

    const updatedStatus = this.calculateOnboardingStatus(customerId);
    await this.updateCustomer(customerId, { onboardingStatus: updatedStatus });

    return true;
  }

  private calculateOnboardingStatus(customerId: string): OnboardingStatus {
    const requiredSteps = this.onboardingSteps.filter(step => step.required);
    const completedRequired = requiredSteps.filter(step => step.status === 'completed').length;
    const inProgressSteps = this.onboardingSteps.filter(step => step.status === 'in_progress').length;

    if (completedRequired === requiredSteps.length) {
      return 'completed';
    } else if (inProgressSteps > 0 || completedRequired > 0) {
      return 'in_progress';
    } else {
      return 'not_started';
    }
  }

  async getOnboardingProgress(customerId: string): Promise<{
    totalSteps: number;
    completedSteps: number;
    requiredSteps: number;
    completedRequiredSteps: number;
    percentComplete: number;
    currentStep?: OnboardingStep;
  }> {
    const steps = await this.getOnboardingSteps(customerId);
    const totalSteps = steps.length;
    const completedSteps = steps.filter(step => step.status === 'completed').length;
    const requiredSteps = steps.filter(step => step.required).length;
    const completedRequiredSteps = steps.filter(step => step.required && step.status === 'completed').length;
    
    const percentComplete = Math.round((completedRequiredSteps / requiredSteps) * 100);
    
    const currentStep = steps.find(step => 
      step.status === 'in_progress' || 
      (step.status === 'pending' && step.required)
    );

    return {
      totalSteps,
      completedSteps,
      requiredSteps,
      completedRequiredSteps,
      percentComplete,
      currentStep,
    };
  }

  async startOnboarding(customerId: string): Promise<boolean> {
    const customer = this.customers.get(customerId);
    if (!customer) {
      return false;
    }

    const firstStep = this.onboardingSteps
      .filter(step => step.required)
      .sort((a, b) => a.order - b.order)[0];

    if (firstStep) {
      await this.updateStepStatus(customerId, firstStep.id, 'in_progress');
    }

    await this.updateCustomer(customerId, { onboardingStatus: 'in_progress' });
    return true;
  }

  async getNextStep(customerId: string): Promise<OnboardingStep | null> {
    const steps = await this.getOnboardingSteps(customerId);
    
    return steps.find(step => 
      step.status === 'pending' && step.required
    ) || steps.find(step => 
      step.status === 'pending'
    ) || null;
  }

  async completeStep(customerId: string, stepId: string, data?: any): Promise<{
    success: boolean;
    nextStep?: OnboardingStep;
    message: string;
  }> {
    const success = await this.updateStepStatus(customerId, stepId, 'completed');
    
    if (!success) {
      return {
        success: false,
        message: 'Failed to complete step',
      };
    }

    await this.processStepCompletion(customerId, stepId, data);

    const nextStep = await this.getNextStep(customerId);
    if (nextStep) {
      await this.updateStepStatus(customerId, nextStep.id, 'in_progress');
    }

    return {
      success: true,
      nextStep: nextStep || undefined,
      message: nextStep 
        ? `Step completed! Moving to: ${nextStep.title}`
        : 'Congratulations! Onboarding completed successfully.',
    };
  }

  private async processStepCompletion(customerId: string, stepId: string, data?: any): Promise<void> {
    switch (stepId) {
      case 'email_verification':
        console.log(`Email verified for customer ${customerId}`);
        break;
      
      case 'profile_completion':
        if (data?.company) {
          await this.updateCustomer(customerId, { company: data.company });
        }
        break;
      
      case 'security_setup':
        console.log(`Security setup completed for customer ${customerId}`);
        break;
      
      case 'payment_method':
        console.log(`Payment method added for customer ${customerId}`);
        break;
      
      case 'preferences':
        if (data?.preferences) {
          await this.updateCustomer(customerId, { preferences: data.preferences });
        }
        break;
      
      case 'api_setup':
        console.log(`API access configured for customer ${customerId}`);
        break;
    }
  }

  async skipStep(customerId: string, stepId: string): Promise<boolean> {
    const step = this.onboardingSteps.find(s => s.id === stepId);
    if (!step || step.required) {
      return false;
    }

    return await this.updateStepStatus(customerId, stepId, 'skipped');
  }

  async getAllCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }

  async getCustomersByStatus(status: OnboardingStatus): Promise<Customer[]> {
    return Array.from(this.customers.values())
      .filter(customer => customer.onboardingStatus === status);
  }
}

export const onboardingService = new OnboardingService();
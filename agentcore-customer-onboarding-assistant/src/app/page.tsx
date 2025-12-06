'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChatInterface } from '@/components/chat/chat-interface';
import { OnboardingProgress } from '@/components/onboarding/onboarding-progress';
import { Users, MessageSquare, BookOpen, Settings } from 'lucide-react';
import { Customer, OnboardingStep, AgentMessage, AgentConfig } from '@/types';
import { onboardingService } from '@/lib/onboarding';
import { AgentCoreService } from '@/lib/agentcore';
import { knowledgeBaseService } from '@/lib/knowledge-base';

export default function Home() {
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);
  const [onboardingSteps, setOnboardingSteps] = useState<OnboardingStep[]>([]);
  const [onboardingProgress, setOnboardingProgress] = useState({
    totalSteps: 0,
    completedSteps: 0,
    requiredSteps: 0,
    completedRequiredSteps: 0,
    percentComplete: 0,
    currentStep: undefined as OnboardingStep | undefined,
  });
  const [agentService, setAgentService] = useState<AgentCoreService | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'onboarding' | 'chat' | 'knowledge'>('dashboard');

  useEffect(() => {
    initializeDemo();
  }, []);

  const initializeDemo = async () => {
    const customerId = await onboardingService.createCustomer({
      email: 'demo@example.com',
      firstName: 'Demo',
      lastName: 'User',
      company: 'Example Corp',
    });

    const customer = await onboardingService.getCustomer(customerId);
    setCurrentCustomer(customer);

    await onboardingService.startOnboarding(customerId);
    await loadOnboardingData(customerId);

    const agentConfig: AgentConfig = {
      modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
      temperature: 0.7,
      maxTokens: 1000,
      policies: [
        {
          name: 'Professional Communication',
          description: 'Maintain professional tone in all interactions',
          rules: ['no personal information', 'professional tone'],
          enabled: true,
        },
        {
          name: 'Data Protection',
          description: 'Protect customer sensitive information',
          rules: ['no sharing personal data', 'secure handling'],
          enabled: true,
        },
      ],
      tools: [
        {
          name: 'knowledge_base',
          type: 'knowledge_base',
          endpoint: '/api/knowledge',
        },
        {
          name: 'onboarding',
          type: 'lambda',
          endpoint: '/api/onboarding',
        },
      ],
    };

    const agent = new AgentCoreService(agentConfig);
    setAgentService(agent);
  };

  const loadOnboardingData = async (customerId: string) => {
    const steps = await onboardingService.getOnboardingSteps(customerId);
    const progress = await onboardingService.getOnboardingProgress(customerId);
    
    setOnboardingSteps(steps);
    setOnboardingProgress({
      ...progress,
      currentStep: progress.currentStep || undefined,
    });
  };

  const handleCompleteStep = async (stepId: string) => {
    if (!currentCustomer) return;

    const result = await onboardingService.completeStep(currentCustomer.id, stepId);
    if (result.success) {
      await loadOnboardingData(currentCustomer.id);
      const updatedCustomer = await onboardingService.getCustomer(currentCustomer.id);
      setCurrentCustomer(updatedCustomer);
    }
  };

  const handleSkipStep = async (stepId: string) => {
    if (!currentCustomer) return;

    await onboardingService.skipStep(currentCustomer.id, stepId);
    await loadOnboardingData(currentCustomer.id);
  };

  const handleAgentMessage = async (message: string): Promise<AgentMessage> => {
    if (!agentService || !currentCustomer) {
      return {
        id: Math.random().toString(36).substr(2, 9),
        content: 'Agent service not available',
        role: 'assistant',
        timestamp: new Date(),
      };
    }

    return await agentService.processMessage(message, [], currentCustomer.id);
  };

  const dashboardStats = [
    {
      title: 'Onboarding Progress',
      value: `${onboardingProgress.percentComplete}%`,
      icon: Users,
      description: 'Required steps completed',
    },
    {
      title: 'Steps Completed',
      value: `${onboardingProgress.completedSteps}/${onboardingProgress.totalSteps}`,
      icon: MessageSquare,
      description: 'Total progress',
    },
    {
      title: 'Knowledge Base',
      value: '5 Articles',
      icon: BookOpen,
      description: 'Help articles available',
    },
    {
      title: 'AI Agent Status',
      value: agentService ? 'Active' : 'Inactive',
      icon: Settings,
      description: 'AgentCore runtime',
    },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'onboarding':
        return (
          <OnboardingProgress
            steps={onboardingSteps}
            currentStep={onboardingProgress.currentStep}
            progress={onboardingProgress}
            onCompleteStep={handleCompleteStep}
            onSkipStep={handleSkipStep}
          />
        );
      
      case 'chat':
        return (
          <ChatInterface
            customerId={currentCustomer?.id}
            onMessage={handleAgentMessage}
          />
        );
      
      case 'knowledge':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Knowledge Base</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-gray-600">
                  Access our comprehensive knowledge base for help with:
                </p>
                <ul className="space-y-2">
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span>Account setup and verification</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span>Security and password requirements</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span>Billing and subscription information</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span>API access and integration</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    <span>Data export and backup options</span>
                  </li>
                </ul>
                <p className="text-sm text-gray-500 mt-4">
                  Ask the AI assistant any questions about these topics for instant help.
                </p>
              </div>
            </CardContent>
          </Card>
        );
      
      default:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {dashboardStats.map((stat, index) => (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">
                          {stat.title}
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {stat.value}
                        </p>
                        <p className="text-xs text-gray-500">
                          {stat.description}
                        </p>
                      </div>
                      <stat.icon className="h-8 w-8 text-gray-400" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {currentCustomer && (
              <Card>
                <CardHeader>
                  <CardTitle>Customer Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Name</p>
                      <p className="font-medium">{currentCustomer.firstName} {currentCustomer.lastName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <p className="font-medium">{currentCustomer.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Company</p>
                      <p className="font-medium">{currentCustomer.company}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Status</p>
                      <p className="font-medium capitalize">{currentCustomer.onboardingStatus.replace('_', ' ')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setActiveTab('onboarding')}
                    >
                      View Onboarding Progress
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setActiveTab('chat')}
                    >
                      Chat with AI Assistant
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setActiveTab('knowledge')}
                    >
                      Browse Knowledge Base
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>AWS AgentCore Features</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm">AgentCore Runtime - Active</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm">Knowledge Base Integration</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm">Policy Enforcement</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm">Response Evaluation</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Customer Onboarding Dashboard
          </h1>
          <p className="text-gray-600">
            Self-service onboarding powered by AWS AgentCore
          </p>
        </div>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'onboarding', label: 'Onboarding' },
            { id: 'chat', label: 'AI Assistant' },
            { id: 'knowledge', label: 'Knowledge Base' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {renderTabContent()}
    </div>
  );
}
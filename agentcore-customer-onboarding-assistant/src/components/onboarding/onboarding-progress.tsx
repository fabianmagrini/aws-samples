'use client';

import React from 'react';
import { CheckCircle, Circle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { OnboardingStep } from '@/types';

interface OnboardingProgressProps {
  steps: OnboardingStep[];
  currentStep?: OnboardingStep;
  progress: {
    totalSteps: number;
    completedSteps: number;
    requiredSteps: number;
    completedRequiredSteps: number;
    percentComplete: number;
  };
  onStepClick?: (stepId: string) => void;
  onCompleteStep?: (stepId: string) => void;
  onSkipStep?: (stepId: string) => void;
}

export function OnboardingProgress({
  steps,
  currentStep,
  progress,
  onStepClick,
  onCompleteStep,
  onSkipStep,
}: OnboardingProgressProps) {
  const getStepIcon = (step: OnboardingStep) => {
    switch (step.status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'in_progress':
        return <Clock className="h-5 w-5 text-blue-500" />;
      default:
        return <Circle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStepStatusText = (step: OnboardingStep) => {
    switch (step.status) {
      case 'completed':
        return 'Completed';
      case 'in_progress':
        return 'In Progress';
      case 'skipped':
        return 'Skipped';
      default:
        return 'Pending';
    }
  };

  const getStepClassName = (step: OnboardingStep) => {
    const baseClasses = 'p-4 border rounded-lg cursor-pointer transition-colors';
    
    switch (step.status) {
      case 'completed':
        return `${baseClasses} border-green-200 bg-green-50 hover:bg-green-100`;
      case 'in_progress':
        return `${baseClasses} border-blue-200 bg-blue-50 hover:bg-blue-100`;
      case 'skipped':
        return `${baseClasses} border-gray-200 bg-gray-50`;
      default:
        return `${baseClasses} border-gray-200 hover:bg-gray-50`;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Onboarding Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Overall Progress</span>
                <span>{progress.percentComplete}% Complete</span>
              </div>
              <Progress value={progress.percentComplete} />
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Required Steps:</span>
                <span className="ml-2 font-semibold">
                  {progress.completedRequiredSteps} / {progress.requiredSteps}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Total Steps:</span>
                <span className="ml-2 font-semibold">
                  {progress.completedSteps} / {progress.totalSteps}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {steps.map((step) => (
              <div
                key={step.id}
                className={getStepClassName(step)}
                onClick={() => onStepClick?.(step.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    {getStepIcon(step)}
                    <div>
                      <h4 className="font-medium flex items-center gap-2">
                        {step.title}
                        {step.required && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                            Required
                          </span>
                        )}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {step.description}
                      </p>
                      <span className="text-xs text-gray-500 mt-1 block">
                        Status: {getStepStatusText(step)}
                      </span>
                    </div>
                  </div>
                  
                  {step.status === 'in_progress' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCompleteStep?.(step.id);
                        }}
                      >
                        Complete
                      </Button>
                      {!step.required && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSkipStep?.(step.id);
                          }}
                        >
                          Skip
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {currentStep && (
        <Card className="border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-700">Current Step</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-3">
              <Clock className="h-6 w-6 text-blue-500" />
              <div>
                <h4 className="font-medium">{currentStep.title}</h4>
                <p className="text-sm text-gray-600">{currentStep.description}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
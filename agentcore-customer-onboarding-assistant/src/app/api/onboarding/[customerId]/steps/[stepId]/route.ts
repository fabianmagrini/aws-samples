import { NextRequest, NextResponse } from 'next/server';
import { onboardingService } from '@/lib/onboarding';

export async function POST(
  request: NextRequest,
  { params }: { params: { customerId: string; stepId: string } }
) {
  try {
    const { customerId, stepId } = params;
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'complete':
        const result = await onboardingService.completeStep(customerId, stepId, data);
        return NextResponse.json(result);

      case 'skip':
        const skipSuccess = await onboardingService.skipStep(customerId, stepId);
        return NextResponse.json({ 
          success: skipSuccess,
          message: skipSuccess ? 'Step skipped successfully' : 'Failed to skip step'
        });

      case 'update_status':
        const statusSuccess = await onboardingService.updateStepStatus(
          customerId,
          stepId,
          data.status
        );
        return NextResponse.json({
          success: statusSuccess,
          message: statusSuccess ? 'Step status updated' : 'Failed to update step status'
        });

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Step action error:', error);
    return NextResponse.json(
      { error: 'Failed to process step action' },
      { status: 500 }
    );
  }
}
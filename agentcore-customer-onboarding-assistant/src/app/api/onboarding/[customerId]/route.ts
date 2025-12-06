import { NextRequest, NextResponse } from 'next/server';
import { onboardingService } from '@/lib/onboarding';

export async function GET(
  request: NextRequest,
  { params }: { params: { customerId: string } }
) {
  try {
    const { customerId } = params;
    
    const customer = await onboardingService.getCustomer(customerId);
    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    const steps = await onboardingService.getOnboardingSteps(customerId);
    const progress = await onboardingService.getOnboardingProgress(customerId);

    return NextResponse.json({
      customer,
      steps,
      progress,
    });
  } catch (error) {
    console.error('Onboarding data error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch onboarding data' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { customerId: string } }
) {
  try {
    const { customerId } = params;
    const body = await request.json();
    const { updates } = body;

    const success = await onboardingService.updateCustomer(customerId, updates);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    const updatedCustomer = await onboardingService.getCustomer(customerId);
    return NextResponse.json({ customer: updatedCustomer });
  } catch (error) {
    console.error('Customer update error:', error);
    return NextResponse.json(
      { error: 'Failed to update customer' },
      { status: 500 }
    );
  }
}
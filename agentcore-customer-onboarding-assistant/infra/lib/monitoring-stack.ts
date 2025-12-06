import * as cdk from 'aws-cdk-lib';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as cloudwatch_actions from 'aws-cdk-lib/aws-cloudwatch-actions';
import { Construct } from 'constructs';

export interface MonitoringStackProps extends cdk.StackProps {
  appName: string;
  alertEmail?: string;
  retentionDays?: number;
}

export class MonitoringStack extends cdk.Stack {
  public readonly applicationLogGroup: logs.LogGroup;
  public readonly agentLogGroup: logs.LogGroup;
  public readonly apiLogGroup: logs.LogGroup;
  public readonly alarmTopic?: sns.Topic;

  constructor(scope: Construct, id: string, props: MonitoringStackProps) {
    super(scope, id, props);

    const { appName, alertEmail, retentionDays = 30 } = props;

    // Create CloudWatch Log Groups
    this.applicationLogGroup = new logs.LogGroup(this, 'ApplicationLogGroup', {
      logGroupName: `/aws/${appName}/application`,
      retention: this.getRetention(retentionDays),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    this.agentLogGroup = new logs.LogGroup(this, 'AgentLogGroup', {
      logGroupName: `/aws/${appName}/agent`,
      retention: this.getRetention(retentionDays),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    this.apiLogGroup = new logs.LogGroup(this, 'ApiLogGroup', {
      logGroupName: `/aws/${appName}/api`,
      retention: this.getRetention(retentionDays),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Lambda-specific log group
    const lambdaLogGroup = new logs.LogGroup(this, 'LambdaLogGroup', {
      logGroupName: `/aws/lambda/${appName}-api`,
      retention: this.getRetention(retentionDays),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ECS log group
    const ecsLogGroup = new logs.LogGroup(this, 'EcsLogGroup', {
      logGroupName: `/ecs/${appName}`,
      retention: this.getRetention(retentionDays),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Create SNS topic for alarms if email provided
    if (alertEmail) {
      this.alarmTopic = new sns.Topic(this, 'AlarmTopic', {
        topicName: `${appName}-alarms`,
        displayName: 'Customer Onboarding Application Alarms',
      });

      this.alarmTopic.addSubscription(
        new subscriptions.EmailSubscription(alertEmail)
      );
    }

    // Create CloudWatch Dashboard
    const dashboard = new cloudwatch.Dashboard(this, 'Dashboard', {
      dashboardName: `${appName}-monitoring`,
    });

    // Add widgets to dashboard
    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'Application Errors',
        left: [
          new cloudwatch.Metric({
            namespace: 'AWS/Lambda',
            metricName: 'Errors',
            dimensionsMap: {
              FunctionName: `${appName}-api`,
            },
            statistic: 'Sum',
            period: cdk.Duration.minutes(5),
          }),
        ],
      }),
      new cloudwatch.GraphWidget({
        title: 'API Response Times',
        left: [
          new cloudwatch.Metric({
            namespace: 'AWS/Lambda',
            metricName: 'Duration',
            dimensionsMap: {
              FunctionName: `${appName}-api`,
            },
            statistic: 'Average',
            period: cdk.Duration.minutes(5),
          }),
        ],
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'Invocations',
        left: [
          new cloudwatch.Metric({
            namespace: 'AWS/Lambda',
            metricName: 'Invocations',
            dimensionsMap: {
              FunctionName: `${appName}-api`,
            },
            statistic: 'Sum',
            period: cdk.Duration.minutes(5),
          }),
        ],
      }),
      new cloudwatch.GraphWidget({
        title: 'Concurrent Executions',
        left: [
          new cloudwatch.Metric({
            namespace: 'AWS/Lambda',
            metricName: 'ConcurrentExecutions',
            dimensionsMap: {
              FunctionName: `${appName}-api`,
            },
            statistic: 'Maximum',
            period: cdk.Duration.minutes(5),
          }),
        ],
      })
    );

    // Create CloudWatch Alarms if SNS topic exists
    if (this.alarmTopic) {
      // Lambda Error Alarm
      const errorAlarm = new cloudwatch.Alarm(this, 'LambdaErrorAlarm', {
        alarmName: `${appName}-lambda-errors`,
        alarmDescription: 'Alert when Lambda function errors exceed threshold',
        metric: new cloudwatch.Metric({
          namespace: 'AWS/Lambda',
          metricName: 'Errors',
          dimensionsMap: {
            FunctionName: `${appName}-api`,
          },
          statistic: 'Sum',
          period: cdk.Duration.minutes(5),
        }),
        threshold: 5,
        evaluationPeriods: 1,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      errorAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

      // Lambda Duration Alarm
      const durationAlarm = new cloudwatch.Alarm(this, 'LambdaDurationAlarm', {
        alarmName: `${appName}-lambda-duration`,
        alarmDescription: 'Alert when Lambda function duration is too high',
        metric: new cloudwatch.Metric({
          namespace: 'AWS/Lambda',
          metricName: 'Duration',
          dimensionsMap: {
            FunctionName: `${appName}-api`,
          },
          statistic: 'Average',
          period: cdk.Duration.minutes(5),
        }),
        threshold: 10000, // 10 seconds
        evaluationPeriods: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      durationAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

      // Lambda Throttle Alarm
      const throttleAlarm = new cloudwatch.Alarm(this, 'LambdaThrottleAlarm', {
        alarmName: `${appName}-lambda-throttles`,
        alarmDescription: 'Alert when Lambda function is throttled',
        metric: new cloudwatch.Metric({
          namespace: 'AWS/Lambda',
          metricName: 'Throttles',
          dimensionsMap: {
            FunctionName: `${appName}-api`,
          },
          statistic: 'Sum',
          period: cdk.Duration.minutes(5),
        }),
        threshold: 1,
        evaluationPeriods: 1,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      throttleAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));
    }

    // Outputs
    new cdk.CfnOutput(this, 'ApplicationLogGroupName', {
      value: this.applicationLogGroup.logGroupName,
      description: 'Application log group name',
      exportName: `${appName}-app-log-group`,
    });

    new cdk.CfnOutput(this, 'AgentLogGroupName', {
      value: this.agentLogGroup.logGroupName,
      description: 'Agent log group name',
      exportName: `${appName}-agent-log-group`,
    });

    new cdk.CfnOutput(this, 'DashboardUrl', {
      value: `https://console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards:name=${appName}-monitoring`,
      description: 'CloudWatch Dashboard URL',
    });

    if (this.alarmTopic) {
      new cdk.CfnOutput(this, 'AlarmTopicArn', {
        value: this.alarmTopic.topicArn,
        description: 'SNS topic ARN for alarms',
        exportName: `${appName}-alarm-topic-arn`,
      });
    }
  }

  private getRetention(days: number): logs.RetentionDays {
    const retentionMap: { [key: number]: logs.RetentionDays } = {
      1: logs.RetentionDays.ONE_DAY,
      3: logs.RetentionDays.THREE_DAYS,
      5: logs.RetentionDays.FIVE_DAYS,
      7: logs.RetentionDays.ONE_WEEK,
      14: logs.RetentionDays.TWO_WEEKS,
      30: logs.RetentionDays.ONE_MONTH,
      60: logs.RetentionDays.TWO_MONTHS,
      90: logs.RetentionDays.THREE_MONTHS,
      180: logs.RetentionDays.SIX_MONTHS,
      365: logs.RetentionDays.ONE_YEAR,
    };

    return retentionMap[days] || logs.RetentionDays.ONE_MONTH;
  }
}

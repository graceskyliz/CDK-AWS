import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ecsPatterns from 'aws-cdk-lib/aws-ecs-patterns';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as ecr from 'aws-cdk-lib/aws-ecr';

export class Cdk4Stack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // VPC por defecto
    const vpc = ec2.Vpc.fromLookup(this, 'DefaultVPC', { isDefault: true });

    // Cluster ECS
    const cluster = new ecs.Cluster(this, 'CrudCluster', { vpc });

    // Usa el rol existente del laboratorio para ejecución y permisos dentro del task
    const labRole = iam.Role.fromRoleArn(
      this,
      'LabRole',
      'arn:aws:iam::491122239383:role/LabRole',
      { mutable: false }
    );

    // Task Definition
    const taskDef = new ecs.FargateTaskDefinition(this, 'TaskDef', {
      cpu: 256,
      memoryLimitMiB: 512,
      executionRole: labRole,
      taskRole: labRole,
    });

    // Imagen desde ECR (api-students:latest)
    const repo = ecr.Repository.fromRepositoryName(this, 'ApiRepo', 'api-students');

    taskDef.addContainer('web', {
      image: ecs.ContainerImage.fromEcrRepository(repo, 'latest'),
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: 'crud' }),
      portMappings: [{ containerPort: 8000 }],
    });

    // Servicio con ALB público y tarea en subredes públicas (IP pública para alcanzar ECR/S3)
    const svc = new ecsPatterns.ApplicationLoadBalancedFargateService(this, 'CrudService', {
      cluster,
      taskDefinition: taskDef,
      desiredCount: 1,
      publicLoadBalancer: true,
      assignPublicIp: true,
      taskSubnets: { subnetType: ec2.SubnetType.PUBLIC },
      listenerPort: 80,
    });

    // Health check: más permisivo para no trabarse por un 404 inicial
    svc.targetGroup.configureHealthCheck({
      path: '/students',            // si prefieres: path: '/'
      healthyHttpCodes: '200-499',
      interval: cdk.Duration.seconds(30),
    });

    new cdk.CfnOutput(this, 'ServiceURL', {
      value: `http://${svc.loadBalancer.loadBalancerDnsName}`,
    });
  }
}

#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { Cdk4Stack } from '../lib/cdk4-stack';

const app = new cdk.App();

new Cdk4Stack(app, 'Cdk4Stack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
  // 👇 sintetizador que NO depende de bootstrap
  synthesizer: new cdk.CliCredentialsStackSynthesizer(),
});

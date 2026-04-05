/* ===================================================
   CloudUnify — AWS Provider (EC2, S3, VPC)
   =================================================== */

const { getUserProviderConfig, isUserProviderConfigured } = require('../config');

// Lazy-load SDK clients to avoid import errors if not installed
let EC2Client, DescribeInstancesCommand, DescribeVpcsCommand, DescribeSubnetsCommand, DescribeSecurityGroupsCommand;
let S3Client, ListBucketsCommand, GetBucketLocationCommand;

function loadSDK() {
  if (!EC2Client) {
    const ec2 = require('@aws-sdk/client-ec2');
    EC2Client = ec2.EC2Client;
    DescribeInstancesCommand = ec2.DescribeInstancesCommand;
    DescribeVpcsCommand = ec2.DescribeVpcsCommand;
    DescribeSubnetsCommand = ec2.DescribeSubnetsCommand;
    DescribeSecurityGroupsCommand = ec2.DescribeSecurityGroupsCommand;
  }
  if (!S3Client) {
    const s3 = require('@aws-sdk/client-s3');
    S3Client = s3.S3Client;
    ListBucketsCommand = s3.ListBucketsCommand;
    GetBucketLocationCommand = s3.GetBucketLocationCommand;
  }
}

function getEC2Client(creds) {
  loadSDK();
  return new EC2Client({
    region: creds.region || 'us-east-1',
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
    },
  });
}

function getS3Client(creds) {
  loadSDK();
  return new S3Client({
    region: creds.region || 'us-east-1',
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
    },
  });
}

// ─── Compute Instances ──────────────────────────────

async function getComputeInstances(userId) {
  if (!isUserProviderConfigured(userId, 'aws')) return [];

  const creds = getUserProviderConfig(userId, 'aws');
  const ec2 = getEC2Client(creds);
  const response = await ec2.send(new DescribeInstancesCommand({}));

  const instances = [];
  for (const reservation of (response.Reservations || [])) {
    for (const inst of (reservation.Instances || [])) {
      const nameTag = (inst.Tags || []).find(t => t.Key === 'Name');
      instances.push({
        id: inst.InstanceId,
        name: nameTag ? nameTag.Value : inst.InstanceId,
        provider: 'aws',
        type: 'EC2',
        instanceType: inst.InstanceType || 'unknown',
        region: creds.region || 'us-east-1',
        status: (inst.State?.Name || 'unknown').toLowerCase(),
        ip: inst.PrivateIpAddress || inst.PublicIpAddress || '—',
        publicIp: inst.PublicIpAddress || null,
        launchTime: inst.LaunchTime ? inst.LaunchTime.toISOString() : null,
        cpu: 0,
        memory: 0,
        cost: 0, // Cost estimation would require Pricing API
      });
    }
  }

  return instances;
}

// ─── Storage Buckets ────────────────────────────────

async function getStorageBuckets(userId) {
  if (!isUserProviderConfigured(userId, 'aws')) return [];

  const creds = getUserProviderConfig(userId, 'aws');
  const s3 = getS3Client(creds);
  const response = await s3.send(new ListBucketsCommand({}));

  const buckets = [];
  for (const bucket of (response.Buckets || [])) {
    let region = creds.region || 'us-east-1';
    try {
      const locResp = await s3.send(new GetBucketLocationCommand({ Bucket: bucket.Name }));
      region = locResp.LocationConstraint || 'us-east-1';
    } catch {
      // Some buckets may deny GetBucketLocation — use default region
    }

    buckets.push({
      id: bucket.Name,
      name: bucket.Name,
      provider: 'aws',
      type: 'S3',
      region,
      size: '—',
      objects: 0,
      cost: 0,
      usagePercent: 0,
      createdAt: bucket.CreationDate ? bucket.CreationDate.toISOString() : null,
    });
  }

  return buckets;
}

// ─── Networks (VPCs) ────────────────────────────────

async function getNetworks(userId) {
  if (!isUserProviderConfigured(userId, 'aws')) return [];

  const creds = getUserProviderConfig(userId, 'aws');
  const ec2 = getEC2Client(creds);

  const [vpcsResp, subnetsResp, sgsResp] = await Promise.all([
    ec2.send(new DescribeVpcsCommand({})),
    ec2.send(new DescribeSubnetsCommand({})),
    ec2.send(new DescribeSecurityGroupsCommand({})),
  ]);

  const vpcs = (vpcsResp.Vpcs || []).map(vpc => {
    const nameTag = (vpc.Tags || []).find(t => t.Key === 'Name');
    const vpcSubnets = (subnetsResp.Subnets || []).filter(s => s.VpcId === vpc.VpcId);
    const vpcSGs = (sgsResp.SecurityGroups || []).filter(sg => sg.VpcId === vpc.VpcId);

    return {
      id: vpc.VpcId,
      name: nameTag ? nameTag.Value : vpc.VpcId,
      provider: 'aws',
      type: 'VPC',
      cidr: vpc.CidrBlock || '—',
      subnets: vpcSubnets.length,
      securityGroups: vpcSGs.length,
      region: creds.region || 'us-east-1',
      isDefault: vpc.IsDefault || false,
    };
  });

  return vpcs;
}

module.exports = { getComputeInstances, getStorageBuckets, getNetworks };

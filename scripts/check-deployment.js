#!/usr/bin/env node
/**
 * Script to skip production deployments on Vercel
 * Only allows preview deployments (non-main/master branches)
 */

const { execSync } = require('child_process');

// Production branches to skip
const productionBranches = ['main', 'master'];

function getBranchName() {
  // Try Vercel environment variable first
  if (process.env.VERCEL_GIT_COMMIT_REF) {
    return process.env.VERCEL_GIT_COMMIT_REF;
  }
  
  // Try other common environment variables
  if (process.env.GIT_BRANCH) {
    return process.env.GIT_BRANCH;
  }
  
  // Fallback to git command
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { 
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore']
    }).trim();
    return branch;
  } catch (error) {
    // If git command fails, default to allowing deployment (safer for previews)
    console.warn('Could not determine branch name, allowing deployment');
    return '';
  }
}

const branch = getBranchName();

if (productionBranches.includes(branch)) {
  console.log(`⏭️  Skipping production deployment for branch: ${branch}`);
  console.log(`   Only preview deployments are enabled.`);
  process.exit(1); // Exit with error code to skip deployment
}

console.log(`✅ Allowing preview deployment for branch: ${branch}`);
process.exit(0); // Exit with success code to allow deployment


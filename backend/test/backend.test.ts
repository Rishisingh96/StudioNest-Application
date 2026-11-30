import http from 'http';
import path from 'path';
import app from '../src/app';
import { calculateAlbumPricing } from '../src/utils/albumCalculation';
import { sanitizeFilename, validatePathWithinDirectory } from '../src/utils/security';
import { AppError } from '../src/utils/appError';

interface TestResult {
  name: string;
  category: 'Unit' | 'Security' | 'Integration';
  status: 'PASSED' | 'FAILED' | 'BLOCKED';
  details: string;
}

const results: TestResult[] = [];

function recordTest(name: string, category: 'Unit' | 'Security' | 'Integration', fn: () => void | Promise<void>) {
  return async () => {
    try {
      await fn();
      results.push({ name, category, status: 'PASSED', details: 'Assertion verified' });
    } catch (err: unknown) {
      const error = err as Error;
      results.push({ name, category, status: 'FAILED', details: error.message });
    }
  };
}

async function runTests() {
  console.log('🧪 Starting Automated Backend Verification Suite...\n');

  // --- UNIT TESTS ---

  // 1. Album Calculation Test
  await recordTest('Album Calculation - Standard Tier', 'Unit', () => {
    const pricing = calculateAlbumPricing({
      sheets: 20,
      paperType: 'lustre',
      coverType: 'hardcover',
      size: '12x18',
    });
    if (!pricing || typeof pricing.totalPrice !== 'number' || pricing.totalPrice <= 0) {
      throw new Error(`Expected valid totalPrice, got ${JSON.stringify(pricing)}`);
    }
    if (pricing.sheets !== 20) {
      throw new Error(`Expected 20 sheets, got ${pricing.sheets}`);
    }
  })();

  // 2. Album Calculation - Premium Tier Multiplier
  await recordTest('Album Calculation - Leather & Metallic Premium Tier', 'Unit', () => {
    const basePricing = calculateAlbumPricing({
      sheets: 10,
      paperType: 'lustre',
      coverType: 'hardcover',
      size: '12x18',
    });
    const premiumPricing = calculateAlbumPricing({
      sheets: 10,
      paperType: 'metallic',
      coverType: 'leather',
      size: '12x18',
    });
    if (premiumPricing.totalPrice <= basePricing.totalPrice) {
      throw new Error(`Premium pricing (${premiumPricing.totalPrice}) should exceed base pricing (${basePricing.totalPrice})`);
    }
  })();

  // 3. AppError Status Code Assignment
  await recordTest('AppError Class - Status Code & Operational Flag', 'Unit', () => {
    const err400 = new AppError('Bad request test', 400);
    const err404 = new AppError('Not found test', 404);
    const err500 = new AppError('Server error test', 500);

    if (err400.statusCode !== 400 || err400.status !== 'fail' || !err400.isOperational) {
      throw new Error('400 AppError misconfigured');
    }
    if (err404.statusCode !== 404 || err404.status !== 'fail') {
      throw new Error('404 AppError misconfigured');
    }
    if (err500.statusCode !== 500 || err500.status !== 'error') {
      throw new Error('500 AppError misconfigured');
    }
  })();

  // --- SECURITY TESTS ---

  // 4. Path Traversal Defense
  await recordTest('Security - Path Traversal Blocking (../ and ..\\)', 'Security', () => {
    const baseDir = path.resolve(process.cwd(), 'uploads');

    // Safe path within directory
    const safePath = validatePathWithinDirectory(baseDir, 'safe-folder');
    if (!safePath.startsWith(baseDir)) {
      throw new Error(`Safe path escaped directory: ${safePath}`);
    }

    // Traversal attack 1: Unix style
    let caughtTraversal1 = false;
    try {
      validatePathWithinDirectory(baseDir, '../../etc/passwd');
    } catch {
      caughtTraversal1 = true;
    }
    if (!caughtTraversal1) {
      throw new Error('Failed to block Unix-style traversal ../../etc/passwd');
    }

    // Traversal attack 2: Windows style
    let caughtTraversal2 = false;
    try {
      validatePathWithinDirectory(baseDir, '..\\..\\Windows\\System32');
    } catch {
      caughtTraversal2 = true;
    }
    if (!caughtTraversal2) {
      throw new Error('Failed to block Windows-style traversal ..\\..\\');
    }
  })();

  // 5. Filename Sanitization
  await recordTest('Security - Filename Sanitization', 'Security', () => {
    const dangerousName = '..\\..\\malicious<test>:script.jpg\0';
    const clean = sanitizeFilename(dangerousName);

    if (clean.includes('..') || clean.includes('<') || clean.includes('>') || clean.includes('\0')) {
      throw new Error(`Filename was not properly sanitized: ${clean}`);
    }
    if (!clean.endsWith('.jpg')) {
      throw new Error(`Sanitized filename lost extension: ${clean}`);
    }
  })();

  // --- INTEGRATION TESTS (Express HTTP Engine on ephemeral port) ---

  const server = http.createServer(app);
  let baseUrl = '';

  await new Promise<void>((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      } else {
        reject(new Error('Failed to get server address'));
      }
    });
  });

  try {
    // 6. Base / Health Endpoint
    await recordTest('HTTP Integration - GET / (App running)', 'Integration', async () => {
      const res = await fetch(`${baseUrl}/`);
      if (res.status !== 200) {
        throw new Error(`Expected status 200, got ${res.status}`);
      }
      const text = await res.text();
      if (!text.includes('StudioNest API')) {
        throw new Error(`Unexpected body: ${text}`);
      }
    })();

    // 7. Protected Auth Endpoint without Token -> 401
    await recordTest('HTTP Integration - GET /api/auth/profile (401 Unauthorized)', 'Integration', async () => {
      const res = await fetch(`${baseUrl}/api/auth/profile`);
      if (res.status !== 401) {
        throw new Error(`Expected 401 Unauthorized, got ${res.status}`);
      }
      const data = (await res.json()) as { message?: string };
      if (!data.message || !data.message.toLowerCase().includes('authorized')) {
        throw new Error(`Expected unauthorized message, got: ${JSON.stringify(data)}`);
      }
    })();

    // 8. Protected Orders Endpoint without Token -> 401
    await recordTest('HTTP Integration - GET /api/orders (401 Unauthorized)', 'Integration', async () => {
      const res = await fetch(`${baseUrl}/api/orders`);
      if (res.status !== 401) {
        throw new Error(`Expected 401 Unauthorized, got ${res.status}`);
      }
    })();

    // 9. Protected Analytics Endpoint without Admin Token -> 401
    await recordTest('HTTP Integration - GET /api/analytics (401 Unauthorized)', 'Integration', async () => {
      const res = await fetch(`${baseUrl}/api/analytics`);
      if (res.status !== 401) {
        throw new Error(`Expected 401 Unauthorized, got ${res.status}`);
      }
    })();

    // 10. CORS Preflight Check
    await recordTest('HTTP Integration - OPTIONS CORS Preflight', 'Integration', async () => {
      const res = await fetch(`${baseUrl}/api/products`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'http://localhost:3000',
          'Access-Control-Request-Method': 'GET',
        },
      });
      // Express CORS returns 204 or 200 for OPTIONS
      if (res.status !== 200 && res.status !== 204) {
        throw new Error(`Expected 200/204 for CORS preflight, got ${res.status}`);
      }
    })();

  } finally {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  }

  // --- Print Summary ---
  console.log('\n========================================');
  console.log('       BACKEND QA TEST RESULTS          ');
  console.log('========================================');
  let passedCount = 0;
  let failedCount = 0;

  for (const r of results) {
    const icon = r.status === 'PASSED' ? '✅' : '❌';
    console.log(`${icon} [${r.category}] ${r.name}: ${r.status} (${r.details})`);
    if (r.status === 'PASSED') passedCount++;
    else failedCount++;
  }

  console.log('----------------------------------------');
  console.log(`Total: ${results.length} | Passed: ${passedCount} | Failed: ${failedCount}`);
  console.log('========================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

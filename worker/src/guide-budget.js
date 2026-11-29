import { searchReservationCost } from './guide-search-profile.js';
import { checkStagingSearchTest, STAGING_SECOND_SEARCH_TEST } from './guide-staging-test.js';
import { guideDeploymentPolicy } from './guide-deployment-policy.js';

const DAY = 86400000;
const MINUTE = 60000;

function positive(value, fallback, maximum) {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > maximum) throw new TypeError('Invalid Guide budget configuration.');
  return n;
}

/** One durable object name for the whole deployment; never one per visitor. */
export class GuideBudget {
  constructor(ctx, env) { this.storage = ctx.storage; this.env = env; }

  async fetch(request) {
    const reply = (value, status = 200) => new Response(JSON.stringify(value), {
      status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
    try {
      const path = new URL(request.url).pathname;
      if (request.method !== 'POST' || !['/admit', '/reserve', '/release', '/consume-proof'].includes(path)) return reply({ allowed: false }, 405);
      const data = await request.json();
      if (!data || typeof data !== 'object' || Array.isArray(data)) return reply({ allowed: false }, 400);
      // Release-reviewed undiscounted prices, in micro-USD per million tokens.
      // Input byte bound + 2048 protocol/token overhead; output includes reasoning.
      const policy = guideDeploymentPolicy(this.env);
      const inputRate = positive(this.env.GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION, undefined, 1000000000);
      const outputRate = positive(this.env.GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION, undefined, 1000000000);
      if (data.operation !== undefined && !['answer', 'web_search'].includes(data.operation)) return reply({ allowed: false }, 400);
      const cost = data.operation === 'web_search'
        ? searchReservationCost({ ...this.env, GUIDE_OPENAI_MODEL: policy.searchModel },
          positive(policy.searchInputRate, undefined, 1000000000), positive(policy.searchOutputRate, undefined, 1000000000))
        : Math.ceil((34816 * inputRate + 600 * outputRate) / 1000000);
      const dailyBudget = positive(this.env.GUIDE_DAILY_BUDGET_MICRO_USD, 500000, policy.maximumDailyBudget);
      const lifetimeBudget = positive(this.env.GUIDE_LIFETIME_BUDGET_MICRO_USD, 1000000, policy.maximumLifetimeBudget);
      const maximumLifetimeRequests = positive(this.env.GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS, 1000, 1000);
      if (path !== '/release') checkStagingSearchTest(this.env);
      const now = Date.now();
      const day = Math.floor(now / DAY); const minute = Math.floor(now / MINUTE);
      return await this.storage.transaction(async txn => {
        const stored = await txn.get('ledger');
        // Second test grants exactly one additional reservation on the ORIGINAL ledger.
        // Never seed missing history, refund the first attempt or interpret cap=2 as two new calls.
        if (path !== '/release' && this.env.GUIDE_STAGING_TEST_MODE === STAGING_SECOND_SEARCH_TEST) {
          const priorCost = searchReservationCost(this.env, inputRate, outputRate);
          if ((path === '/reserve' && data.operation !== 'web_search') ||
              stored?.lifetimeAttempts !== 1 || stored.lifetimeSpent !== priorCost) {
            return reply({ allowed: false }, 429);
          }
        }
        const ledger = stored ?? { day, minute, lifetimeSpent: 0, lifetimeAttempts: 0,
          dailySpent: 0, dailyCalls: 0, dailyAdmissions: 0, clients: {}, leases: [] };
        if (ledger.day !== day) Object.assign(ledger, { day, dailySpent: 0, dailyCalls: 0, dailyAdmissions: 0 });
        if (ledger.minute !== minute) Object.assign(ledger, { minute, clients: {}, minuteCalls: 0 });
        ledger.leases = ledger.leases.filter(lease => lease.expiresAt > now);
        if (path === '/release') {
          if (typeof data.leaseId !== 'string') return reply({ allowed: false }, 400);
          ledger.leases = ledger.leases.filter(lease => lease.id !== data.leaseId);
          await txn.put('ledger', ledger); return reply({ allowed: true });
        }
        if (typeof data.client !== 'string' || !/^[a-f0-9]{64}$/.test(data.client)) return reply({ allowed: false }, 400);
        if (path === '/consume-proof') {
          if (this.env.GUIDE_PUBLIC_MODE !== 'turnstile-v1' || !/^[a-f0-9]{64}$/.test(data.tokenHash ?? '')) return reply({ allowed: false }, 400);
          const proofs = (ledger.proofs ?? []).filter(p => p.expiresAt > now);
          if (proofs.length >= 512 || proofs.some(p => p.hash === data.tokenHash)) return reply({ allowed: false }, 429);
          proofs.push({ hash: data.tokenHash, expiresAt: now + 360000 });
          ledger.proofs = proofs; await txn.put('ledger', ledger); return reply({ allowed: true });
        }
        const client = ledger.clients[data.client] ?? { admissions: 0, calls: 0 };
        // Bound retained clients and ingress even if an attacker rotates IPs.
        if (!ledger.clients[data.client] && Object.keys(ledger.clients).length >= 128) return reply({ allowed: false }, 429);
        if (path === '/admit') {
          if (client.admissions >= policy.clientAdmissions || ledger.dailyAdmissions >= policy.dailyAdmissions) return reply({ allowed: false }, 429);
          client.admissions += 1; ledger.dailyAdmissions += 1;
        } else {
          if (client.calls >= policy.clientCalls || ledger.dailyCalls >= policy.dailyCalls || ledger.leases.length >= policy.concurrent ||
              (policy.globalCallsPerMinute && (ledger.minuteCalls ?? 0) >= policy.globalCallsPerMinute) ||
              ledger.dailySpent + cost > dailyBudget || ledger.lifetimeSpent + cost > lifetimeBudget ||
              ledger.lifetimeAttempts >= maximumLifetimeRequests) return reply({ allowed: false }, 429);
          client.calls += 1; ledger.dailyCalls += 1; ledger.dailySpent += cost;
          if (policy.expo) ledger.minuteCalls = (ledger.minuteCalls ?? 0) + 1;
          ledger.lifetimeSpent += cost; ledger.lifetimeAttempts += 1;
          const leaseId = crypto.randomUUID();
          ledger.leases.push({ id: leaseId, expiresAt: now + policy.leaseMs });
          ledger.clients[data.client] = client;
          await txn.put('ledger', ledger);
          return reply({ allowed: true, leaseId });
        }
        ledger.clients[data.client] = client;
        await txn.put('ledger', ledger); return reply({ allowed: true });
      });
    } catch { return reply({ allowed: false }, 503); }
  }
}

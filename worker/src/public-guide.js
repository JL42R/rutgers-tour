import { createProductionGuideHandler } from './production-guide.js';
export { GuideBudget } from './guide-budget.js';

// Separate Worker/script => separate Durable Object namespace and secrets.
export default { fetch: createProductionGuideHandler({ publicAccess: true }) };

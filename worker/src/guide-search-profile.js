// Official model/pricing documentation checked 2026-11-28. No live request made.
// A model change needs a new reviewed bound; low search context is not a token cap.
export const SEARCH_MODEL = 'gpt-5.4-mini-2026-03-17';
export function searchReservationCost(env, inputRate, outputRate) {
  if (env.GUIDE_ENABLE_WEB_SEARCH !== '1' || env.GUIDE_OPENAI_MODEL !== SEARCH_MODEL ||
      inputRate < 750000 || outputRate < 4500000) throw new TypeError('Search pricing is not reviewed.');
  // At most one tool call means at most two model passes: reserve a full 400k
  // input context for EACH pass, the total output allowance, and one $0.01 tool call.
  // Do not refund based on provider usage. This deliberately over-reserves actual cost.
  return Math.ceil((800000 * inputRate + 600 * outputRate) / 1000000) + 10000;
}

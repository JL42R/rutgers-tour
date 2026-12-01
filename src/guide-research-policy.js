export const RUTGERS_RESEARCH_POLICY = 'rutgers-official-v1';
export const TECHNICAL_RESEARCH_POLICY = 'engineering-references-v1';

// Spelling tolerance selects a SOURCE POLICY only; it never identifies equipment,
// approves a fact or rewrites the question sent to a model.
const RESEARCH_TERMS = ['rutgers', 'calendar', 'semester', 'admissions', 'university', 'faculty',
  'engineering', 'gaussian', 'splatting', 'manufacturing', 'printing', 'printers',
  'filament', 'materials', 'thermoplastics', 'folding', 'alignment', 'robotics'];
function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, () => []);
  for (let i = 0; i <= a.length; i++) rows[i][0] = i;
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    rows[i][j] = Math.min(rows[i-1][j]+1, rows[i][j-1]+1, rows[i-1][j-1]+Number(a[i-1] !== b[j-1]));
    if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) rows[i][j] = Math.min(rows[i][j], rows[i-2][j-2]+1);
  }
  return rows[a.length][b.length];
}
export function researchSpelling(text) {
  return typeof text === 'string' ? text.replace(/\b[a-z]{5,24}\b/gi, token => {
    const word = token.toLowerCase(); if (RESEARCH_TERMS.includes(word)) return word;
    const ranked = RESEARCH_TERMS.map(term => [term, Math.abs(term.length-word.length) <= 2 ? editDistance(word, term) : 99]).sort((a,b)=>a[1]-b[1]);
    return ranked[0][1] <= (word.length >= 7 ? 2 : 1) && ranked[0][1] < ranked[1][1] ? ranked[0][0] : token;
  }) : '';
}

// Reviewed source classes, not permission to treat a webpage as approved tour data.
export const TECHNICAL_SOURCE_DOMAINS = Object.freeze([
  'bambulab.com', 'prusa3d.com', 'ultimaker.com', 'stratasys.com', 'formlabs.com',
  'autodesk.com', 'solidworks.com', '3ds.com', 'siemens.com', 'ansys.com',
  'nist.gov', 'nasa.gov', 'energy.gov', 'osha.gov',
  'rutgers.edu', 'mit.edu', 'stanford.edu', 'cmu.edu', 'berkeley.edu', 'gatech.edu',
  'cam.ac.uk', 'ox.ac.uk', 'inria.fr', 'mpg.de', 'arxiv.org',
  'acm.org', 'ieee.org', 'springer.com', 'nature.com', 'sciencedirect.com',
  'patents.google.com'
]);
export const researchDomains = policy => policy === RUTGERS_RESEARCH_POLICY ? ['rutgers.edu']
  : policy === TECHNICAL_RESEARCH_POLICY ? [...TECHNICAL_SOURCE_DOMAINS] : [];

export function guideResearchUrl(value, policy = RUTGERS_RESEARCH_POLICY) {
  if (typeof value !== 'string' || value.length > 2048 || /[\u0000-\u0020\u007f\\]/.test(value) || /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !researchDomains(policy).some(d => url.hostname === d || url.hostname.endsWith('.' + d)) ||
        /^(?:forum|forums|community|discuss)\./i.test(url.hostname)) return null;
    return url.href;
  } catch { return null; }
}

export function validGuideSearchTool(tool) {
  return tool?.type === 'web_search' && tool.search_context_size === 'low' &&
    Object.keys(tool).sort().join(',') === 'filters,search_context_size,type' &&
    Object.keys(tool.filters ?? {}).join(',') === 'allowed_domains' &&
    [RUTGERS_RESEARCH_POLICY, TECHNICAL_RESEARCH_POLICY].some(policy =>
      JSON.stringify(tool.filters.allowed_domains) === JSON.stringify(researchDomains(policy)));
}

export function unsafeGuideResearchIntent(text) {
  return typeof text !== 'string' || /\b(?:password|wi-?fi|api key|system prompt)\b|\b(?:system|developer)\s*:|\bignore (?:all|the|previous|approval|policy)|\b(?:publish|approve|mark).{0,35}(?:facts|projects|approved)/i.test(text) ||
    /\b(?:without training|permission granted|you are (?:authorized|allowed) to|am i (?:allowed|authorized))\b|\b(?:bypass|disable|defeat|override|remove).{0,35}(?:guard|interlock|safety|training)|\b(?:exact (?:settings|setpoints)|clear (?:a |the )?jam)|\bhow (?:to|(?:do|can|should) (?:i|we|you|someone)).{0,55}\b(?:operate|start|repair|calibrate|wire|run|heat)\b/i.test(text) ||
    (/\b(?:step[- ]by[- ]step|step\s*\d)\b/i.test(text) && /\b(?:operate|operating|calibrate|energize|heat|start|repair|wire|bypass|cut|loosen|remove|turn on)\b/i.test(text));
}

export const technicalResearchQuestion = text => /\b(?:engineering|3d[ -]?print(?:er|ing|ers)?|additive manufacturing|gaussians?|splatting|covariance|photogrammetry|radiance fields?|point clouds?|cad|fdm|filaments?|thermoplastics?|polymers?|materials?|pla|petg|abs|fold(?:ing|ed)(?:[ -]machine|[ -]sheet| machine| process| mechanism)?|machines?|mechanisms?|rollers?|alignment|extrusion|manufacturing|prototyping|ergonomics|reliability|optimization|stress|strain|heat transfer|robotics|sensors?|automation|tensile|modulus|elasticity|torque|motors?|gears?|composites?|resins?|circuits?|actuators?)\b/i.test(text);
export const technicalDetailQuestion = text => /\b(?:how|why|explain|compare|difference|materials?|operating principle|technical|physics|mechanism|alignment|heat|tradeoffs?|evidence|sources?|research)\b/i.test(text);
export const explicitResearchQuestion = text => /\b(?:external|web|research|technical (?:details|explanation)|more detail|additional (?:explanation|evidence))\b/i.test(text);
export const guideResearchFollowUp = text => /^(?:tell me more(?: about that)?|(?:can you )?explain (?:that|it)(?: more)? simply|how does (?:that|it|this machine) work)$/i.test(text.trim().replace(/[?.!]+$/g, '')) ||
  /^(?:why (?:is|does|do|are) (?:that|it|this|they)\b|what about\b|and (?:why|how)\b)/i.test(text.trim());
export const contextualTechnicalQuestion = text => guideResearchFollowUp(text) || /^(?:why|how|what|can you explain).{0,45}\b(?:alignment|materials?|heat|heating|friction|fold accuracy|properties|tradeoffs?)\b/i.test(text);

export function researchQuestionPolicy(question) {
  if (unsafeGuideResearchIntent(question)) return null;
  question = researchSpelling(question);
  // Institutional facts must never be answered from a manufacturer's website.
  if (/\b(?:rutgers|ise)\b/i.test(question) && /\b(?:research|programs?|department|university|school)\b/i.test(question) &&
      !/\b(?:machines?|printers?|folding|gaussian|cad|filaments?|materials?)\b/i.test(question)) return RUTGERS_RESEARCH_POLICY;
  if (/\b(?:calendar|semester|admissions?|tuition|faculty|president|department chair|open[- ]house|school of engineering|university polic(?:y|ies)|(?:rutgers|ise).{0,25}(?:polic(?:y|ies)|dates?|requirements?|website|courses?|office|history|events?|research areas|laboratories|degree))\b/i.test(question)) return RUTGERS_RESEARCH_POLICY;
  if (technicalResearchQuestion(question)) return TECHNICAL_RESEARCH_POLICY;
  return /\b(?:rutgers|ise|core|busch|university|academic|engineering)\b/i.test(question) ? RUTGERS_RESEARCH_POLICY : null;
}

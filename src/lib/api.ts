/**
 * Client for spiritx-registration_and_submission FastAPI backend.
 * Set VITE_API_BASE_URL in Vercel (and locally) before opening registration.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

/**
 * Team registration has ended, whatever VITE_REGISTRATION_OPEN says. Set to false to bring back
 * the countdown and registration form (the API's REGISTRATION_OPEN must also be true).
 */
export const registrationClosed: boolean = true;
export const registrationOpen = !registrationClosed && import.meta.env.VITE_REGISTRATION_OPEN === 'true';
/**
 * Link-only extension: while registration is closed to the public, #/register still shows the form
 * for people who were sent the link. No register buttons appear elsewhere. To end it, set this to
 * false and set the API's REGISTRATION_OPEN=false.
 */
export const registerPageOpen: boolean = true;
/** Shows the proposal form in the team portal on #/register. The API enforces the real window. */
export const proposalsOpen = import.meta.env.VITE_PROPOSALS_OPEN === 'true';
/** Shows the prototype form in the team portal on #/register. */
export const prototypesOpen = import.meta.env.VITE_PROTOTYPES_OPEN === 'true';
/** The team-code login appears whenever either submission is open. */
export const portalOpen = proposalsOpen || prototypesOpen;

function parseDeadline(raw: string | undefined): Date | null {
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Display copy of the backend's PROPOSAL_DEADLINE (ISO with offset, e.g. 2026-12-03T23:59:00+05:30). */
export const proposalDeadline = parseDeadline(import.meta.env.VITE_PROPOSAL_DEADLINE);
/** Display copy of the backend's PROTOTYPE_DEADLINE. */
export const prototypeDeadline = parseDeadline(import.meta.env.VITE_PROTOTYPE_DEADLINE);

/** Formats a deadline in Sri Lanka time, e.g. "3 Dec 2026, 11:59 PM". */
export function formatDeadline(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Colombo',
  }).format(date);
}

/** True while proposals are switched on and the display deadline has not passed. */
export function proposalsAcceptingNow(now = Date.now()): boolean {
  return proposalsOpen && (proposalDeadline === null || now < proposalDeadline.getTime());
}

/** Proposal template as a Word file, served from public/. */
export const PROPOSAL_TEMPLATE_DOCX_URL = '/SpiritX_2.0_Team_Proposal_Template.docx';
/** The same template as a shared Google Doc, for teams who'd rather copy it to their Drive. */
export const PROPOSAL_TEMPLATE_GDOC_URL =
  'https://docs.google.com/document/d/17PVuqbYJPZ4UQZGN3KURVroQTb_LNZUUALQ_yIm0N10/edit?usp=sharing';
/** The team-code portal page. */
export const PORTAL_HREF = '#/portal';
/** Where "register" links go: the form page once open, otherwise the register section on home. */
export const REGISTER_HREF = registrationOpen ? '#/register' : '#register';

/**
 * The site's main call-to-action buttons. Once registration has closed they become
 * "Submit proposal", and after the proposal deadline they disappear (null).
 */
export function primaryCta(registerLabel: string): { href: string; label: string } | null {
  if (!registrationClosed) return { href: REGISTER_HREF, label: registerLabel };
  return proposalsAcceptingNow() ? { href: PORTAL_HREF, label: 'Submit proposal' } : null;
}
/** Official delegate booklet link. */
export const DELEGATE_BOOKLET_URL = 'https://spiritx.moraspirit.com/delegate-booklet';
/** Official WhatsApp group link for registered teams. */
export const WHATSAPP_GROUP_URL =
  (import.meta.env.VITE_WHATSAPP_GROUP_URL as string | undefined) ||
  'https://chat.whatsapp.com/IohCBDmrCfN4GsbOORvlYE?s=cl&p=a&mlu=4&ilr=4';
export const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '';
export const apiConfigured = Boolean(API_BASE);

export type MemberPayload = {
  member_number: number;
  name: string;
  university_reg_no: string;
  email: string;
  whatsapp: string;
};

export type LeaderPayload = {
  name: string;
  university_reg_no: string;
  email: string;
  whatsapp: string;
};

export type TeamRegistrationPayload = {
  team_name: string;
  university: string;
  team_size: number;
  leader: LeaderPayload;
  members: MemberPayload[];
  cf_turnstile_response: string;
};

/** `SX-` plus 32 hex characters, emailed to the team leader at registration. */
export const TEAM_CODE_PATTERN = /^SX-[A-F0-9]{32}$/;

export function normalizeTeamCode(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

/**
 * Sri Lankan phone number regex:
 * Accepts local format (07X XXXXXXX, 011 XXXXXXX) and international format (+94 7X XXXXXXX, +94 07X..., 0094..., 94...).
 * Supports spaces, hyphens, parentheses, and dots.
 * - Mobile: 070, 071, 072, 074, 075, 076, 077, 078 followed by 7 digits
 * - Fixed line: 011, 021-027, 031-038, 041, 045, 047, 051-055, 057, 063, 065-067, 081, 091 followed by 7 digits
 */
export const SRI_LANKAN_PHONE_RE =
  /^(?:(?:\+?94|0094)\s?0?|0)?(?:7[01245678]\d{7}|(?:11|2[1-7]|3[1-8]|4[157]|5[1-57]|6[35-7]|81|91)\d{7})$/;

export function isValidSriLankanPhone(value: string): boolean {
  if (!value) return false;
  const cleaned = value.trim().replace(/[\s\-().]/g, '');
  return SRI_LANKAN_PHONE_RE.test(cleaned);
}

export type TeamStatus = {
  team_name: string;
  proposal_submitted: boolean;
  /** The proposal currently on record. Absent from an API that does not allow replacing it. */
  proposal_title?: string | null;
  proposal_submitted_at?: string | null;
  prototype_submitted: boolean;
  /** The prototype currently on record. Absent from an API that does not allow replacing it. */
  prototype?: PrototypeRecord | null;
};

export type PrototypeRecord = {
  project_title: string;
  github_url: string;
  youtube_url: string;
  description: string;
  submitted_at: string | null;
};

export type ProposalPayload = {
  project_title: string;
  proposal_file: File;
  /** Turnstile token — sent under the hyphenated form field name. */
  turnstileToken: string;
};

export type PrototypePayload = {
  project_title: string;
  github_url: string;
  youtube_url: string;
  description: string;
  cf_turnstile_response: string;
};

export type ApiError = {
  status: number;
  message: string;
  /** Field-level messages when the backend returns a Pydantic 422 array. */
  fields?: Record<string, string>;
};

function detailToMessage(detail: unknown, status: number): { message: string; fields?: Record<string, string> } {
  if (status === 429) {
    return { message: 'Too many submissions from this network. Please wait a minute and try again.' };
  }
  if (status === 401) {
    return { message: 'That team code does not match any registered team.' };
  }
  if (typeof detail === 'string') {
    return { message: detail };
  }
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    const parts: string[] = [];
    for (const item of detail) {
      if (!item || typeof item !== 'object') continue;
      const loc = Array.isArray((item as { loc?: unknown }).loc)
        ? ((item as { loc: unknown[] }).loc.filter((x) => typeof x === 'string') as string[])
        : [];
      const raw = typeof (item as { msg?: unknown }).msg === 'string' ? (item as { msg: string }).msg : '';
      // Pydantic prefixes custom validator messages with "Value error, ".
      const msg = raw.replace(/^Value error,\s*/, '');
      const key = loc.slice(1).join('.') || loc.join('.') || 'form';
      if (msg) {
        fields[key] = msg;
        parts.push(msg);
      }
    }
    return {
      message: parts[0] ?? 'Please check the form and try again.',
      fields: Object.keys(fields).length ? fields : undefined,
    };
  }
  if (detail && typeof detail === 'object' && 'message' in detail) {
    return { message: String((detail as { message: unknown }).message) };
  }
  return { message: `Request failed (${status}). Please try again.` };
}

async function parseError(res: Response): Promise<ApiError> {
  let detail: unknown;
  try {
    const body = await res.json();
    detail = body?.detail ?? body;
  } catch {
    detail = undefined;
  }
  const { message, fields } = detailToMessage(detail, res.status);
  return { status: res.status, message, fields };
}

export async function registerTeam(
  payload: TeamRegistrationPayload,
): Promise<{ message: string; emailSent: boolean }> {
  if (!API_BASE) throw { status: 0, message: 'API is not configured yet.' } satisfies ApiError;

  const res = await fetch(`${API_BASE}/teams/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw await parseError(res);
  const data = (await res.json()) as { message?: string; email_status?: string };
  return { message: data.message ?? 'Team registered successfully!', emailSent: data.email_status !== 'failed' };
}

/** Checks a team code and returns the team's submission status. 401 means the code is wrong. */
export async function getTeamStatus(teamCode: string): Promise<TeamStatus> {
  if (!API_BASE) throw { status: 0, message: 'API is not configured yet.' } satisfies ApiError;

  const res = await fetch(`${API_BASE}/teams/me`, {
    headers: { Accept: 'application/json', 'X-Team-Code': teamCode },
  });

  if (!res.ok) throw await parseError(res);
  return (await res.json()) as TeamStatus;
}

export async function submitProposal(teamCode: string, payload: ProposalPayload): Promise<{ message: string }> {
  if (!API_BASE) throw { status: 0, message: 'API is not configured yet.' } satisfies ApiError;

  const form = new FormData();
  form.append('project_title', payload.project_title);
  form.append('proposal_file', payload.proposal_file);
  // Proposals router uses the hyphenated Turnstile alias.
  form.append('cf-turnstile-response', payload.turnstileToken);

  const res = await fetch(`${API_BASE}/proposals/`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'X-Team-Code': teamCode },
    body: form,
  });

  if (!res.ok) throw await parseError(res);
  const data = (await res.json()) as { message?: string };
  return { message: data.message ?? 'Proposal submitted successfully.' };
}

export async function submitPrototype(teamCode: string, payload: PrototypePayload): Promise<{ message: string }> {
  if (!API_BASE) throw { status: 0, message: 'API is not configured yet.' } satisfies ApiError;

  const res = await fetch(`${API_BASE}/prototypes/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Team-Code': teamCode },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw await parseError(res);
  const data = (await res.json()) as { message?: string };
  return { message: data.message ?? 'Prototype submitted successfully.' };
}

export function isApiError(err: unknown): err is ApiError {
  return Boolean(err && typeof err === 'object' && 'status' in err && 'message' in err);
}

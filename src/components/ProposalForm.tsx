import { useState } from 'react';
import { Check, Clock } from 'lucide-react';
import Turnstile from './Turnstile.tsx';
import ProposalTemplateLink from './ProposalTemplateLink.tsx';
import {
  apiConfigured,
  formatDeadline,
  isApiError,
  proposalDeadline,
  submitProposal,
  turnstileSiteKey,
} from '../lib/api.ts';

const MAX_PDF_BYTES = 10 * 1024 * 1024;

type ProposalFormProps = {
  teamCode: string;
  submitted: boolean;
  /** Title and time of the proposal on record, when the API reports them. */
  currentTitle?: string | null;
  submittedAt?: string | null;
  /** Called with the title after an upload; without it when the API says the status is stale. */
  onSubmitted: (title?: string) => void;
};

function deadlinePassed(): boolean {
  return proposalDeadline !== null && Date.now() >= proposalDeadline.getTime();
}

/** Heading and due date, plus the template downloads while proposals are still accepted. */
function ProposalHeader({ closed }: { closed: boolean }) {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-medium text-foreground sm:text-2xl">Proposal submission</h2>
      {proposalDeadline ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden />
          {closed ? 'Closed' : 'Due'} {formatDeadline(proposalDeadline)} (Sri Lanka time)
        </p>
      ) : null}
      {closed ? null : <ProposalTemplateLink />}
    </div>
  );
}

export default function ProposalForm({
  teamCode,
  submitted,
  currentTitle,
  submittedAt,
  onSubmitted,
}: ProposalFormProps) {
  const [projectTitle, setProjectTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [token, setToken] = useState<string | null>(null);
  // Turnstile tokens are single-use: remount the widget after every attempt.
  const [captchaKey, setCaptchaKey] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // The API is the real gate: a 403 means it has closed proposals, whatever the display deadline says.
  const [closedByApi, setClosedByApi] = useState(false);
  const [replacing, setReplacing] = useState(false);

  const closed = closedByApi || deadlinePassed();
  const submittedDate = submittedAt ? new Date(submittedAt) : null;

  const resetForm = () => {
    setProjectTitle('');
    setFile(null);
    setFormError(null);
    setToken(null);
  };

  const startReplacing = () => {
    resetForm();
    setSuccess(null);
    setProjectTitle(currentTitle ?? '');
    setReplacing(true);
  };

  const cancelReplacing = () => {
    resetForm();
    setReplacing(false);
  };

  const onFile = (f: File | null) => {
    setFormError(null);
    if (!f) {
      setFile(null);
      return;
    }
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Proposal must be a PDF file.');
      setFile(null);
      return;
    }
    if (f.size > MAX_PDF_BYTES) {
      setFormError('PDF must be 10 MB or smaller.');
      setFile(null);
      return;
    }
    setFile(f);
  };

  const canSubmit =
    apiConfigured && Boolean(file) && Boolean(turnstileSiteKey) && Boolean(token) && !pending;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccess(null);

    if (!apiConfigured) {
      setFormError('API is not configured yet.');
      return;
    }
    if (!file) {
      setFormError('Please attach your proposal PDF.');
      return;
    }
    if (turnstileSiteKey && !token) {
      setFormError('Please complete the CAPTCHA.');
      return;
    }

    setPending(true);
    try {
      const result = await submitProposal(teamCode, {
        project_title: projectTitle.trim(),
        proposal_file: file,
        turnstileToken: token ?? '',
      });
      setSuccess(result.message);
      resetForm();
      setReplacing(false);
      onSubmitted(projectTitle.trim());
    } catch (err) {
      if (isApiError(err)) {
        if (err.status === 403) setClosedByApi(true);
        else setFormError(err.message);
        if (err.status === 409) onSubmitted();
      } else setFormError('Something went wrong. Please try again.');
    } finally {
      setToken(null);
      setCaptchaKey((k) => k + 1);
      setPending(false);
    }
  };

  if (submitted && (!replacing || closed)) {
    return (
      <section className="space-y-4">
        <ProposalHeader closed={closed} />
        <div className="space-y-3 rounded-2xl border border-border/70 bg-card/50 p-4">
          <p role="status" className="flex items-start gap-2 text-sm text-brand-ink">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {success ?? 'Your team’s proposal has been received.'}
          </p>
          {currentTitle ? (
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Project title</dt>
                <dd className="mt-0.5 break-words text-foreground">{currentTitle}</dd>
              </div>
              {submittedDate && !Number.isNaN(submittedDate.getTime()) ? (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">Submitted</dt>
                  <dd className="mt-0.5 text-foreground">{formatDeadline(submittedDate)} (Sri Lanka time)</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          {closed ? (
            <p className="text-sm text-muted-foreground">
              Proposal submissions are closed. This is your team’s final proposal.
            </p>
          ) : currentTitle ? (
            <>
              <p className="text-sm text-muted-foreground">
                You can replace it until submissions close. Only the latest version is evaluated.
              </p>
              <button
                type="button"
                onClick={startReplacing}
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand-ink"
              >
                Replace proposal
              </button>
            </>
          ) : null}
        </div>
      </section>
    );
  }

  if (closed) {
    return (
      <section className="space-y-4">
        <ProposalHeader closed />
        <div className="rounded-2xl border border-border/70 bg-card/50 p-4">
          <p className="text-sm font-medium text-foreground">Proposal submissions are closed.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The deadline has passed, so new proposals can no longer be accepted. If you think this is a mistake,{' '}
            <a href="#contact" className="text-brand-ink underline-offset-4 hover:underline">
              contact the organisers
            </a>
            .
          </p>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} className="w-full space-y-5 text-left">
      <div className="space-y-2">
        <ProposalHeader closed={false} />
        <p className="text-sm text-muted-foreground">
          Download the proposal template (.docx) or copy it to your Google Drive (File → Make a copy), and edit it
          with your team. Save the final version as a PDF (File → Save as / Download → PDF, max 10 MB) and upload
          it below. One proposal per team; you can replace it until submissions close.
        </p>
        {submitted ? (
          <p className="text-sm text-foreground">
            You are replacing your current proposal. It stays on record until the new one uploads successfully.
          </p>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground" htmlFor="proposal_title">
          Project title
        </label>
        <input
          id="proposal_title"
          required
          minLength={3}
          maxLength={100}
          value={projectTitle}
          onChange={(e) => setProjectTitle(e.target.value)}
          className="w-full rounded-xl border border-border bg-background/80 px-3 py-2.5 text-sm outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/30"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground" htmlFor="proposal_file">
          Proposal PDF
        </label>
        <input
          id="proposal_file"
          type="file"
          accept="application/pdf,.pdf"
          required
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-xl border border-border bg-background/80 px-3 py-2.5 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground"
        />
      </div>

      <Turnstile key={captchaKey} onToken={setToken} />

      {!apiConfigured ? (
        <p className="text-sm text-muted-foreground">API base URL is not set — form is wired but inactive.</p>
      ) : null}
      {!turnstileSiteKey ? (
        <p className="text-sm text-muted-foreground">Turnstile site key is not set — submit stays locked.</p>
      ) : null}
      {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-full bg-brand px-6 py-3 text-sm font-medium text-primary-foreground transition-[box-shadow,transform] hover:shadow-brand enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? 'Submitting…' : submitted ? 'Submit new version' : 'Submit proposal'}
      </button>
      {submitted ? (
        <button
          type="button"
          onClick={cancelReplacing}
          disabled={pending}
          className="w-full rounded-full border border-border px-6 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
      ) : null}
    </form>
  );
}

import { useState } from 'react';
import { Check, Clock } from 'lucide-react';
import Turnstile from './Turnstile.tsx';
import {
  apiConfigured,
  formatDeadline,
  isApiError,
  prototypeDeadline,
  submitPrototype,
  turnstileSiteKey,
  type PrototypePayload,
  type PrototypeRecord,
} from '../lib/api.ts';

type PrototypeFormProps = {
  teamCode: string;
  submitted: boolean;
  /** The prototype on record, when the API reports it. */
  current?: PrototypeRecord | null;
  /** Called with what was uploaded; without it when the API says the status is stale. */
  onSubmitted: (sent?: PrototypePayload) => void;
};

const inputClass =
  'w-full rounded-xl border border-border bg-background/80 px-3 py-2.5 text-sm outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/30';

function deadlinePassed(): boolean {
  return prototypeDeadline !== null && Date.now() >= prototypeDeadline.getTime();
}

/** Heading and due date: shown in every state of the section. */
function PrototypeHeader({ closed }: { closed: boolean }) {
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-medium text-foreground sm:text-2xl">Prototype submission</h2>
      {prototypeDeadline ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4 shrink-0 text-brand-ink" aria-hidden />
          {closed ? 'Closed' : 'Due'} {formatDeadline(prototypeDeadline)} (Sri Lanka time)
        </p>
      ) : null}
    </div>
  );
}

export default function PrototypeForm({ teamCode, submitted, current, onSubmitted }: PrototypeFormProps) {
  const [projectTitle, setProjectTitle] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [description, setDescription] = useState('');
  const [token, setToken] = useState<string | null>(null);
  // Turnstile tokens are single-use: remount the widget after every attempt.
  const [captchaKey, setCaptchaKey] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // The API is the real gate: a 403 means it has closed prototypes, whatever the display deadline says.
  const [closedByApi, setClosedByApi] = useState(false);
  const [replacing, setReplacing] = useState(false);

  const closed = closedByApi || deadlinePassed();
  const submittedDate = current?.submitted_at ? new Date(current.submitted_at) : null;

  const fillForm = (record?: PrototypeRecord | null) => {
    setProjectTitle(record?.project_title ?? '');
    setGithubUrl(record?.github_url ?? '');
    setYoutubeUrl(record?.youtube_url ?? '');
    setDescription(record?.description ?? '');
    setErrors({});
    setFormError(null);
    setToken(null);
  };

  const startReplacing = () => {
    fillForm(current);
    setSuccess(null);
    setReplacing(true);
  };

  const cancelReplacing = () => {
    fillForm();
    setReplacing(false);
  };

  const canSubmit = apiConfigured && Boolean(turnstileSiteKey) && Boolean(token) && !pending;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setErrors({});
    setSuccess(null);

    if (!apiConfigured) {
      setFormError('API is not configured yet.');
      return;
    }
    if (turnstileSiteKey && !token) {
      setFormError('Please complete the CAPTCHA.');
      return;
    }

    setPending(true);
    const payload: PrototypePayload = {
      project_title: projectTitle.trim(),
      github_url: githubUrl.trim(),
      youtube_url: youtubeUrl.trim(),
      description: description.trim(),
      cf_turnstile_response: token ?? '',
    };
    try {
      const result = await submitPrototype(teamCode, payload);
      setSuccess(result.message);
      setReplacing(false);
      onSubmitted(payload);
    } catch (err) {
      if (isApiError(err)) {
        if (err.status === 403) setClosedByApi(true);
        else setFormError(err.message);
        if (err.fields) setErrors(err.fields);
        if (err.status === 409) onSubmitted();
      } else setFormError('Something went wrong. Please try again.');
    } finally {
      setToken(null);
      setCaptchaKey((k) => k + 1);
      setPending(false);
    }
  };

  if (submitted && (!replacing || closed)) {
    const rows = current
      ? [
          ['Project title', current.project_title],
          ['GitHub repository', current.github_url],
          ['YouTube demo video', current.youtube_url],
          ['Description', current.description],
        ].filter(([, value]) => value)
      : [];
    return (
      <section className="space-y-4">
        <PrototypeHeader closed={closed} />
        <div className="space-y-3 rounded-2xl border border-border/70 bg-card/50 p-4">
          <p role="status" className="flex items-start gap-2 text-sm text-brand-ink">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {success ?? 'Your team’s prototype has been received.'}
          </p>
          {current ? (
            <dl className="space-y-2 text-sm">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 whitespace-pre-line break-words text-foreground">{value}</dd>
                </div>
              ))}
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
              Prototype submissions are closed. This is your team’s final prototype.
            </p>
          ) : current ? (
            <>
              <p className="text-sm text-muted-foreground">
                You can replace it until submissions close. Only the latest version is evaluated.
              </p>
              <button
                type="button"
                onClick={startReplacing}
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand-ink"
              >
                Replace prototype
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
        <PrototypeHeader closed />
        <div className="rounded-2xl border border-border/70 bg-card/50 p-4">
          <p className="text-sm font-medium text-foreground">Prototype submissions are closed.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            New prototypes can no longer be accepted. If you think this is a mistake,{' '}
            <a href="#contact" className="text-brand-ink underline-offset-4 hover:underline">
              contact the organisers
            </a>
            .
          </p>
        </div>
      </section>
    );
  }

  const fieldError = (key: string) =>
    errors[key] ? <p className="mt-1 text-xs text-destructive">{errors[key]}</p> : null;

  return (
    <form onSubmit={onSubmit} className="w-full space-y-5 text-left">
      <div className="space-y-2">
        <PrototypeHeader closed={false} />
        <p className="text-sm text-muted-foreground">
          Share your public GitHub repository and a YouTube demo video. One prototype per team; you can replace it
          until submissions close.
        </p>
        {submitted ? (
          <p className="text-sm text-foreground">
            You are replacing your current prototype. It stays on record until the new one is submitted successfully.
          </p>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground" htmlFor="prototype_title">
          Project title
        </label>
        <input
          id="prototype_title"
          required
          minLength={2}
          maxLength={100}
          value={projectTitle}
          onChange={(e) => setProjectTitle(e.target.value)}
          className={inputClass}
        />
        {fieldError('project_title')}
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground" htmlFor="github_url">
          GitHub repository
        </label>
        <input
          id="github_url"
          type="url"
          required
          inputMode="url"
          placeholder="https://github.com/owner/repository"
          value={githubUrl}
          onChange={(e) => setGithubUrl(e.target.value)}
          className={`${inputClass} placeholder:text-muted-foreground`}
        />
        {fieldError('github_url')}
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground" htmlFor="youtube_url">
          YouTube demo video
        </label>
        <input
          id="youtube_url"
          type="url"
          required
          inputMode="url"
          placeholder="https://www.youtube.com/watch?v=…"
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
          className={`${inputClass} placeholder:text-muted-foreground`}
        />
        {fieldError('youtube_url')}
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground" htmlFor="prototype_description">
          Description <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <textarea
          id="prototype_description"
          rows={4}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={`${inputClass} resize-y`}
        />
        {fieldError('description')}
      </div>

      <Turnstile key={captchaKey} onToken={setToken} />

      {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-full bg-brand px-6 py-3 text-sm font-medium text-primary-foreground transition-[box-shadow,transform] hover:shadow-brand enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? 'Submitting…' : submitted ? 'Submit new version' : 'Submit prototype'}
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

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useTheme } from '../theme.tsx';
import OrganizerLockup from './OrganizerLockup.tsx';
import { scrollToId } from '../scrollTo.ts';
import { primaryCta, registrationClosed, registrationOpen } from '../lib/api.ts';
import { lift, revealOnce, rise, stagger } from '../motion.ts';

/** Registration opens at midnight Sri Lanka time on 1 Nov 2026. */
export const REGISTRATION_OPENS_AT = new Date('2026-11-01T00:00:00+05:30');

type Remaining = { days: number; hours: number; minutes: number; seconds: number; done: boolean };

function computeRemaining(now: number): Remaining {
  const ms = Math.max(0, REGISTRATION_OPENS_AT.getTime() - now);
  if (ms === 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  const totalSec = Math.floor(ms / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    done: false,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

type RegisterPanelProps = {
  /** h1 on the standalone register page, h2 as a section of home. */
  titleAs?: 'h1' | 'h2';
};

/**
 * "Registration closed" once `registrationClosed` is set. Otherwise a coming-soon panel (live
 * countdown to 1 Nov 2026, static date under prefers-reduced-motion) that becomes a
 * call-to-action to the form page when registration opens.
 */
export default function RegisterPanel({ titleAs: Title = 'h2' }: RegisterPanelProps) {
  const { isDark } = useTheme();
  const [reduceMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [remaining, setRemaining] = useState<Remaining>(() => computeRemaining(Date.now()));

  useEffect(() => {
    if (reduceMotion || registrationClosed) return;
    const id = window.setInterval(() => setRemaining(computeRemaining(Date.now())), 1000);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  if (registrationClosed) {
    const cta = primaryCta('Register your team');
    return (
      <motion.div
        {...revealOnce}
        variants={stagger(0.1)}
        className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-8 text-center sm:px-5 sm:py-14"
      >
        <motion.div variants={rise}>
          <OrganizerLockup forceDark={isDark} size="md" className="mb-5 flex flex-wrap justify-center gap-x-2 gap-y-1" />
        </motion.div>
        <motion.div variants={rise}>
          <p className="eyebrow mb-3">Spirit X 2.0</p>
          <Title className="hero-title text-balance text-[2rem] font-medium leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
            Registration <span className="text-brand">closed</span>
          </Title>
        </motion.div>
        <motion.p variants={rise} className="mt-4 max-w-md text-legible text-sm leading-relaxed text-foreground/85 sm:text-base">
          Team registration for Spirit X 2.0 has ended.
          {cta ? <> Registered teams can submit their proposal with their team code.</> : null}
        </motion.p>
        {cta ? (
          <motion.a
            variants={rise}
            href={cta.href}
            className="mt-8 inline-flex min-h-12 items-center rounded-full bg-brand px-8 py-3.5 text-sm font-medium text-primary-foreground transition-[box-shadow,transform] hover:shadow-brand active:scale-95"
          >
            {cta.label}
          </motion.a>
        ) : null}
      </motion.div>
    );
  }

  if (registrationOpen) {
    return (
      <motion.div
        {...revealOnce}
        variants={stagger(0.1)}
        className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-8 text-center sm:px-5 sm:py-14"
      >
        <motion.div variants={rise}>
          <OrganizerLockup forceDark={isDark} size="md" className="mb-5 flex flex-wrap justify-center gap-x-2 gap-y-1" />
        </motion.div>
        <motion.div variants={rise}>
          <Title className="hero-title text-balance text-[2rem] font-medium leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
            registration <span className="text-brand">is open</span>
          </Title>
        </motion.div>
        <motion.p variants={rise} className="mt-4 max-w-md text-legible text-sm leading-relaxed text-foreground/85 sm:text-base">
          Teams of three or four undergraduates from the same university. Register your team and your leader gets a
          private team code by email, which you&rsquo;ll use to submit your proposal once submissions open.
        </motion.p>
        <motion.a
          variants={rise}
          href="#/register"
          className="mt-8 inline-flex min-h-12 items-center rounded-full bg-brand px-8 py-3.5 text-sm font-medium text-primary-foreground transition-[box-shadow,transform] hover:shadow-brand active:scale-95"
        >
          Register your team
        </motion.a>
      </motion.div>
    );
  }

  return (
    <motion.div
      {...revealOnce}
      variants={stagger(0.1)}
      className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-8 text-center sm:px-5 sm:py-14"
    >
      <motion.div variants={rise}>
        <OrganizerLockup forceDark={isDark} size="md" className="mb-5 flex flex-wrap justify-center gap-x-2 gap-y-1" />
      </motion.div>

      <motion.div variants={rise}>
        <p className="eyebrow mb-3">Spirit X 2.0</p>
        <Title className="hero-title text-balance text-[2rem] font-medium leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
          Registration <span className="text-brand">coming soon</span>
        </Title>
      </motion.div>
      <motion.p variants={rise} className="mt-4 max-w-md text-legible text-sm leading-relaxed text-foreground/85 sm:text-base">
        Team registration opens 1 November 2026. Leave your email below and we&rsquo;ll ping
        you the moment the portal goes live.
      </motion.p>

      {reduceMotion || remaining.done ? (
        <motion.p variants={rise} className="mt-8 font-mono text-sm tracking-wide text-brand-ink">
          {remaining.done ? 'Registration is opening — refresh shortly.' : 'Opens 1 November 2026'}
        </motion.p>
      ) : (
        <motion.div
          variants={stagger(0.07)}
          className="mt-8 grid w-full max-w-md grid-cols-4 gap-1.5 sm:gap-3"
          role="timer"
          aria-live="polite"
          aria-label="Countdown to registration opening"
        >
          {(
            [
              ['days', remaining.days],
              ['hours', remaining.hours],
              ['mins', remaining.minutes],
              ['secs', remaining.seconds],
            ] as const
          ).map(([label, value]) => (
            <motion.div
              variants={lift}
              key={label}
              className="rounded-xl border border-border/70 bg-card/70 px-1.5 py-2.5 backdrop-blur-md sm:rounded-2xl sm:px-3 sm:py-4"
            >
              <div className="font-mono text-xl font-medium tabular-nums text-foreground sm:text-3xl">
                {pad(value)}
              </div>
              <div className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted-foreground sm:text-[10px] sm:tracking-[0.16em]">
                {label}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      <motion.p variants={rise} className="mt-6 break-all font-mono text-xs tracking-wide text-brand-ink/90">
        spiritx.moraspirit.com
      </motion.p>

      <motion.button
        variants={rise}
        type="button"
        onClick={() => scrollToId('nl-email', { focus: true })}
        className="mt-8 min-h-11 rounded-full bg-brand px-7 py-3 text-sm font-medium text-primary-foreground transition-[box-shadow,transform] hover:shadow-brand active:scale-95"
      >
        notify me
      </motion.button>
    </motion.div>
  );
}

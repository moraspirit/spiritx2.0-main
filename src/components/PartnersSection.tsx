import { motion } from 'motion/react';
import OrganizerBadge from './OrganizerBadge.tsx';
import SectionBackdrop from './SectionBackdrop.tsx';
import { lift, revealOnce, rise, stagger } from '../motion.ts';

type Logo = {
  /** Trimmed artwork under public/. */
  src: string;
  /** Intrinsic pixel size, so the card doesn't shift while the image loads. */
  width: number;
  height: number;
  /** Rendered width in px. Set per logo so wide and tall marks carry similar visual weight. */
  displayWidth: number;
};

type Partner = {
  /** Card heading: the partner's official title for the event. */
  title: string;
  name: string;
  /** Omit for MoraSpirit 360, which renders its own badge. */
  logo?: Logo;
  href?: string;
};

/** Only confirmed partners are listed, in display order. */
const PARTNERS: Partner[] = [
  { title: 'Organized by', name: 'MoraSpirit 360', href: 'https://moraspirit.com' },
  {
    title: 'Official Knowledge Partner',
    name: 'Fcode Labs',
    logo: { src: '/partners/fcode-labs-horizontal.webp', width: 720, height: 101, displayWidth: 196 },
  },
  {
    title: 'Official Robotics Partner',
    name: 'Scouts',
    logo: { src: '/partners/scouts-horizontal.webp', width: 720, height: 360, displayWidth: 136 },
  },
  {
    title: 'Bronze Partner',
    name: 'Circles',
    logo: { src: '/partners/circles-trimmed.webp', width: 720, height: 191, displayWidth: 168 },
  },
];

function PartnerCard({ partner }: { partner: Partner }) {
  const { logo } = partner;
  const body = (
    <>
      <h3 className="partner-tier-label">{partner.title}</h3>
      <span className="partner-mark">
        {logo ? (
          <img
            src={logo.src}
            alt={partner.name}
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
            className="partner-logo"
            style={{ width: logo.displayWidth }}
          />
        ) : (
          <OrganizerBadge size="lg" />
        )}
      </span>
    </>
  );

  return (
    <motion.li variants={lift} className="flex list-none">
      {partner.href ? (
        <a href={partner.href} target="_blank" rel="noopener noreferrer" className="partner-card">
          {body}
        </a>
      ) : (
        <div className="partner-card">{body}</div>
      )}
    </motion.li>
  );
}

export default function PartnersSection() {
  return (
    <section id="partners" aria-labelledby="partners-title" className="partners-section relative isolate">
      <SectionBackdrop src="/media/bg/partners-stadium-streaks.webp" position="50% 55%" veil={0.74} />
      <div className="mx-auto max-w-6xl">
        <motion.div {...revealOnce} variants={stagger(0.1)} className="max-w-2xl">
          <motion.h2 variants={rise} id="partners-title" className="text-balance text-4xl font-medium leading-[1.02] tracking-tight sm:text-5xl">
            Organizers <em className="font-serif font-normal text-brand-ink">&amp; partners.</em>
          </motion.h2>
          <motion.p variants={rise} className="mt-4 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            The people putting Spirit X 2.0 on the field.
          </motion.p>
        </motion.div>

        <div className="partner-showcase mt-12 sm:mt-16">
          <motion.ul {...revealOnce} variants={stagger(0.08)} className="partner-grid">
            {PARTNERS.map((partner) => (
              <PartnerCard key={partner.name} partner={partner} />
            ))}
          </motion.ul>
        </div>

        <motion.p {...revealOnce} variants={rise} className="mt-10 text-sm text-muted-foreground">
          Interested in partnering with Spirit X 2.0?{' '}
          <a href="#contact" className="font-medium text-brand-ink underline-offset-4 hover:underline">
            Talk to the organizing committee
          </a>
          .
        </motion.p>
      </div>
    </section>
  );
}

import { useEffect, useRef } from 'react';
import './footer.css';
import AmbientVideo from './AmbientVideo.tsx';
import BrandLogo from './BrandLogo.tsx';
import OrganizerLockup from './OrganizerLockup.tsx';
import { usePrefersLight } from '../usePrefersLight.ts';
import { primaryCta } from '../lib/api.ts';

const NIGHT = { src: '/media/footer-tunnel.mp4', poster: '/media/footer-tunnel.webp' };
const DAY = { src: '/media/footer-daylight.mp4', poster: '/media/footer-daylight.webp' };

const CONTACT_EMAIL = 'spiritx@moraspirit.com';

/** Only what's still useful at the very bottom; the fixed nav covers the sections. */
const LINKS = [
  { label: 'Partners', href: '#partners' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
  { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
];

/** MoraSpirit 360's official profiles. */
const SOCIALS = [
  {
    label: 'GitHub',
    href: 'https://github.com/moraspirit',
    path: 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@Moraspirit360_25',
    path: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15.1V8.9l5.2 3.1L10 15.1Z',
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/MoraSpirit360/',
    path: 'M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/showcase/moraspirit-360/',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451c.979 0 1.778-.773 1.778-1.729V1.73C24 .774 23.205 0 22.225 0z',
  },
];

/** Brightens only the green pixels already in the daylight plate, so one beam travels. */
function OriginalLinePulse() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = canvas?.parentElement?.querySelector('video');
    if (!canvas || !video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const width = 480;
    const height = 270;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;

    const sample = document.createElement('canvas');
    sample.width = width;
    sample.height = height;
    const sampleContext = sample.getContext('2d', { willReadFrequently: true });
    if (!sampleContext) return;

    let mask: Uint8Array | null = null;
    let frame = 0;
    let alive = true;
    const yStart = Math.floor(height * 0.74);

    function capture() {
      if (video!.readyState < 2 || video!.videoWidth === 0) return;
      sampleContext!.drawImage(video!, 0, 0, width, height);
      const pixels = sampleContext!.getImageData(0, 0, width, height).data;
      const next = new Uint8Array(width * height);
      let count = 0;
      for (let y = yStart; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const index = (y * width + x) * 4;
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          if (green > 118 && green > red + 16 && green > blue + 8) {
            next[y * width + x] = 1;
            count++;
          }
        }
      }
      if (count > 30) mask = next;
    }

    // Only paint while the footer is on screen.
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible && alive) frame = requestAnimationFrame(paint);
    });
    observer.observe(canvas);

    function paint(now: number) {
      if (!alive || !visible) return;
      if (!mask) capture();
      context!.clearRect(0, 0, width, height);
      if (mask) {
        const image = context!.createImageData(width, height);
        const data = image.data;
        const phase = (now % 3200) / 3200;
        const span = height - yStart;
        for (let y = yStart; y < height; y++) {
          const along = (height - y) / span;
          let distance = Math.abs(along - phase);
          if (distance > 0.5) distance = 1 - distance;
          const glow = Math.exp(-(distance * distance) / 0.01);
          if (glow < 0.05) continue;
          for (let x = 0; x < width; x++) {
            if (!mask[y * width + x]) continue;
            const index = (y * width + x) * 4;
            data[index] = 210 * glow;
            data[index + 1] = 255 * glow;
            data[index + 2] = 120 * glow;
            data[index + 3] = 255 * glow;
          }
        }
        context!.putImageData(image, 0, 0);
      }
      frame = requestAnimationFrame(paint);
    }

    video.addEventListener('loadeddata', capture);
    return () => {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      video.removeEventListener('loadeddata', capture);
    };
  }, []);

  return <canvas ref={canvasRef} className="footer-led-pulse" />;
}

/** Compact closing band: brand, essential links, socials. */
export default function Footer() {
  const light = usePrefersLight();
  const cta = primaryCta('Register');
  const links = cta ? [cta, ...LINKS] : LINKS;

  return (
    <footer className={light ? 'site-footer is-day' : 'site-footer'} id="site-footer">
      <div className="footer-media" aria-hidden="true">
        <AmbientVideo key={light ? 'day' : 'night'} className="footer-bg" cut={light ? DAY : NIGHT} lazy />
        {light ? <OriginalLinePulse /> : null}
      </div>

      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <BrandLogo className="footer-logo" label="Spirit X 2.0" />
            <OrganizerLockup size="sm" className="mt-4" />
          </div>
        </div>

        <div className="footer-bottom">
          <nav className="footer-links" aria-label="Footer">
            {links.map((link) => (
              <a key={link.label} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="socials">
            {SOCIALS.map((s) => (
              <a href={s.href} aria-label={s.label} key={s.label} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>

          <p className="footer-copy">© 2026 Spirit X 2.0 · University of Moratuwa &amp; MoraSpirit 360</p>
        </div>
      </div>
    </footer>
  );
}

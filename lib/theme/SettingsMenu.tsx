'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { useTheme } from './ThemeProvider';

type Props = {
  /** Show the Light/Dark switch (the admin mockup can turn it off) */
  showTheme?: boolean;
  securityHref?: string;
  redirectAfterSignOut?: string;
};

export default function SettingsMenu({
  showTheme = true,
  securityHref = '/security',
  redirectAfterSignOut = '/login',
}: Props) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: session } = authClient.useSession();
  const twoFactor = Boolean((session?.user as { twoFactorEnabled?: boolean } | undefined)?.twoFactorEnabled);

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const place = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 12, right: window.innerWidth - r.right });
  };

  useLayoutEffect(() => { if (open) place(); }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push(redirectAfterSignOut);
  };

  const themeClass = theme === 'light' ? 'sm-light' : 'sm-dark';

  return (
    <div className={`sm-root ${themeClass}`}>
      <button
        ref={btnRef}
        type="button"
        className="sm-btn"
        aria-label="Settings"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {/* Rendered in a portal so no header (sticky, blurred, overflow) can clip or restack it */}
      {open && pos && createPortal(
        <div
          ref={menuRef}
          className={`sm-menu ${themeClass}`}
          style={{ top: pos.top, right: pos.right }}
          role="menu"
        >
          {showTheme && (
            <>
              <div className="sm-label">Theme</div>
              <div className="sm-theme-row">
                {(['light', 'dark'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`sm-theme-btn ${theme === t ? 'is-on' : ''}`}
                    aria-pressed={theme === t}
                    onClick={() => setTheme(t)}
                  >
                    {t === 'light' ? 'Light' : 'Dark'}
                  </button>
                ))}
              </div>
              <div className="sm-divider" />
            </>
          )}

          <Link href={securityHref} className="sm-item" role="menuitem" onClick={() => setOpen(false)}>
            <span>Security</span>
            <span className={`sm-tfa ${twoFactor ? 'is-on' : ''}`}>{twoFactor ? '2FA on' : '2FA off'}</span>
          </Link>
          <button type="button" className="sm-item" role="menuitem" onClick={handleSignOut}>
            Sign out
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
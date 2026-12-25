'use client';

import { useEffect, useState } from 'react';
import { NO_TRACK_KEY } from '@/lib/analytics/client';

/** Lets the owner exclude this device from the statistics, even when signed out. */
export default function NoTrackToggle() {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    try {
      setChecked(localStorage.getItem(NO_TRACK_KEY) === '1');
    } catch {
      // Storage unavailable: leave unchecked.
    }
  }, []);

  const toggle = (next: boolean) => {
    setChecked(next);
    try {
      if (next) localStorage.setItem(NO_TRACK_KEY, '1');
      else localStorage.removeItem(NO_TRACK_KEY);
    } catch {
      // Storage unavailable: nothing to save.
    }
  };

  return (
    <label htmlFor="no-track" className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
      <input id="no-track" type="checkbox" checked={checked} onChange={(e) => toggle(e.target.checked)} />
      Ne pas me compter sur cet appareil
    </label>
  );
}

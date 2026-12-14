'use client';

import { useEffect } from 'react';

export function AccountActivity() {
  useEffect(() => {
    fetch('/api/account/activity/', { method: 'POST' }).catch(() => {});
  }, []);
  return null;
}

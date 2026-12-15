'use client';

import { ReactNode } from 'react';

export function NoBulkCopy({ children }: { children: ReactNode }) {
  return (
    <div className="no-bulk-copy" onCopy={event => event.preventDefault()} onCut={event => event.preventDefault()}>
      {children}
    </div>
  );
}

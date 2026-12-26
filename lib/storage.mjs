import { createFileRecordStore } from './record-store.mjs';

// Check the same write/rename/read operations used by the file outbox.
// This proves current filesystem access, not that a hosting volume survives replacement.
export async function probeLeadStorage(directory = process.env.LEAD_DIRECTORY || 'data/leads') {
  return createFileRecordStore({ directory }).probe();
}

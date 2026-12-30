export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startLeadRetryLoop } = await import('./lib/leads.mjs');
    startLeadRetryLoop();
  }
}

export function localDateValue(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function showingMessage(form) {
  const preferences = [];
  const date = String(form.preferredDate || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const parsed = new Date(date + 'T00:00:00Z');
    if (!Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date) preferences.push('Preferred showing date: ' + date);
  }
  const periods = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' };
  const formats = { person: 'In person', video: 'Video tour, if available' };
  if (periods[form.preferredPeriod]) preferences.push('Preferred time: ' + periods[form.preferredPeriod]);
  if (formats[form.tourFormat]) preferences.push('Preferred tour: ' + formats[form.tourFormat]);
  preferences.push('Showing request only; availability and appointment require confirmation by PRIME.');
  return preferences.join('\n') + (form.message ? '\n\nMy questions: ' + String(form.message).slice(0, 3700) : '');
}

export function safeArticleHtml(html) {
  const content = String(html || '');
  if (/<\s*(script|iframe|object|embed|form|svg)\b|\bon[a-z]+\s*=|javascript\s*:/i.test(content)) return '';
  return content;
}

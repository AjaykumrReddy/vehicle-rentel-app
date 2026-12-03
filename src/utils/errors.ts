/** Pull a readable message out of an axios/FastAPI error. */
export function getErrorMessage(err: any, fallback: string): string {
  const detail = err?.response?.data?.detail ?? err?.response?.data?.message;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg); // FastAPI validation error
  if (err && !err.response) return 'No connection. Check your internet and try again.';
  return fallback;
}

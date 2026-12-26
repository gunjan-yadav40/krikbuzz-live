export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return false;
    const data: unknown = await res.json();
    return (
      typeof data === 'object' &&
      data !== null &&
      (data as { status?: unknown }).status === 'ok'
    );
  } catch {
    return false;
  }
}
export type UpdateState = 'idle' | 'checking' | 'updating' | 'latest' | 'offline' | 'failed' | 'unavailable';

export async function checkForUpdate(onState: (state: UpdateState) => void) {
  const reg = await navigator.serviceWorker?.getRegistration();
  if (!reg) {
    onState('unavailable');
    return;
  }

  onState('checking');
  try {
    await reg.update();
  } catch {
    onState('offline');
    return;
  }

  const worker = reg.installing || reg.waiting;
  if (!worker) {
    onState('latest');
    return;
  }

  onState('updating');
  const timer = setTimeout(() => onState('failed'), 120000);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    clearTimeout(timer);
    window.location.reload();
  }, { once: true });
  worker.addEventListener('statechange', () => {
    if (worker.state === 'redundant') {
      clearTimeout(timer);
      onState('failed');
    }
  });
}

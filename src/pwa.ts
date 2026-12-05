import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaState {
  isOnline: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  canPromptInstall: boolean;
  updateReady: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let updateReady = false;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let changeListener: (() => void) | null = null;

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function getPwaState(): PwaState {
  return {
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isStandalone: detectStandalone(),
    isIOS: detectIOS(),
    canPromptInstall: deferredPrompt !== null,
    updateReady,
  };
}

export function initPwa(onChange: () => void): void {
  changeListener = onChange;

  window.addEventListener('online', () => {
    changeListener?.();
  });

  window.addEventListener('offline', () => {
    changeListener?.();
  });

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    changeListener?.();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    changeListener?.();
  });

  try {
    updateSWFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        updateReady = true;
        changeListener?.();
      },
      onOfflineReady() {
        changeListener?.();
      },
    });
  } catch {
    // Service worker registration skipped if unsupported
  }
}

export async function promptInstallApp(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  changeListener?.();
  return choice.outcome;
}

export async function applyAppUpdate(): Promise<void> {
  if (updateSWFn) {
    await updateSWFn(true);
  } else {
    window.location.reload();
  }
}

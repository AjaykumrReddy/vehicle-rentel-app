import { errorLogger } from './errorLogger';

declare const ErrorUtils: {
  getGlobalHandler: () => (error: any, isFatal?: boolean) => void;
  setGlobalHandler: (handler: (error: any, isFatal?: boolean) => void) => void;
};

let installed = false;

/** Sends uncaught JavaScript errors to the server log, then lets the normal crash screen run. Native crashes are not covered. */
export function installCrashReporting() {
  if (installed) return;
  installed = true;
  errorLogger.initialize().catch(() => {});
  try {
    const previous = ErrorUtils.getGlobalHandler();
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      try {
        errorLogger.logError({
          type: isFatal ? 'FATAL_JS_ERROR' : 'JS_ERROR',
          message: String(error?.message ?? error).slice(0, 500),
          stack: String(error?.stack ?? '').slice(0, 3000),
          userAction: 'uncaught',
        });
      } catch { /* never block the crash handler */ }
      previous(error, isFatal);
    });
  } catch { /* ErrorUtils is not available */ }
}

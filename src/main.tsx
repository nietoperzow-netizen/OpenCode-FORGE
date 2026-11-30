import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Buforowanie powiadomień ResizeObserver przez requestAnimationFrame zapobiega
// błędom „ResizeObserver loop completed with undelivered notifications” w Chromium
// podczas synchronicznego przeliczania wymiarów węzłów i kontenera w React Flow.
if (typeof window !== 'undefined' && typeof window.ResizeObserver === 'function') {
  const NativeResizeObserver = window.ResizeObserver;

  window.ResizeObserver = class BufferedResizeObserver extends NativeResizeObserver {
    private cancelPending: (() => void) | null = null;
    private removeTarget: ((target: Element) => void) | null = null;

    constructor(callback: ResizeObserverCallback) {
      let rafId: number | null = null;
      let pendingByTarget = new Map<Element, ResizeObserverEntry>();

      super((entries, observer) => {
        for (const entry of entries) {
          pendingByTarget.set(entry.target, entry);
        }

        if (rafId !== null) return;

        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          if (pendingByTarget.size === 0) return;

          const batch = Array.from(pendingByTarget.values()).filter(
            (entry) => entry.target.isConnected
          );
          pendingByTarget = new Map();

          if (batch.length > 0) {
            callback(batch, observer);
          }
        });
      });

      this.cancelPending = () => {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        pendingByTarget.clear();
      };

      this.removeTarget = (target: Element) => {
        pendingByTarget.delete(target);
      };
    }

    override unobserve(target: Element): void {
      this.removeTarget?.(target);
      super.unobserve(target);
    }

    override disconnect(): void {
      this.cancelPending?.();
      super.disconnect();
    }
  };
}

createRoot(document.getElementById('root')!).render(<App />);

import { useEffect, useState } from 'react';
import {
  subscribeLoading,
  type LoadingSnapshot,
} from '../utils/loadingBus';

export function useGlobalLoading(): LoadingSnapshot & { bootVisible: boolean } {
  const [snapshot, setSnapshot] = useState<LoadingSnapshot>({
    readCount: 0,
    mutationCount: 0,
    routeActive: false,
    label: '',
  });
  const [bootVisible, setBootVisible] = useState<boolean>(true);

  useEffect(() => subscribeLoading(setSnapshot), []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let minDone = false;
    let loadDone = document.readyState === 'complete';

    const tryFinish = () => {
      if (minDone && loadDone) setBootVisible(false);
    };

    const minTimer = window.setTimeout(() => {
      minDone = true;
      tryFinish();
    }, 360);

    const maxTimer = window.setTimeout(() => {
      setBootVisible(false);
    }, 1100);

    const onLoad = () => {
      loadDone = true;
      tryFinish();
    };

    if (!loadDone) {
      window.addEventListener('load', onLoad, { once: true });
    }

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
      window.removeEventListener('load', onLoad);
    };
  }, []);

  return { ...snapshot, bootVisible };
}

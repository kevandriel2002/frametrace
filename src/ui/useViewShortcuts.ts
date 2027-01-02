import { useEffect } from 'react';
import { togglePin } from '../store/pin';
import { viewStore } from '../store/viewStore';
import { isFormField } from './Keyboard';

export function useViewShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isFormField(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.repeat) return;

      if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        viewStore.getState().requestCamera('frame');
      } else if (event.key === 'Home') {
        event.preventDefault();
        viewStore.getState().requestCamera('reset');
      } else if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        togglePin();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}


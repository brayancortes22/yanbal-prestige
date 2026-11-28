import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Sincroniza un estado de cadena con un parámetro de búsqueda en la URL (`?key=value`).
 * Omite el parámetro cuando coincide con `defaultValue` para mantener URLs limpias.
 */
export function useQueryParamState<T extends string = string>(
  key: string,
  defaultValue: NoInfer<T>
): [T, (value: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get(key);
  const value = (raw !== null ? raw : defaultValue) as T;

  const setValue = useCallback(
    (nextValue: T) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!nextValue || nextValue === defaultValue) {
            next.delete(key);
          } else {
            next.set(key, nextValue);
          }
          return next;
        },
        { replace: true }
      );
    },
    [defaultValue, key, setSearchParams]
  );

  return [value, setValue];
}

/**
 * Sincroniza el número de página actual (>= 1) con la URL (`?page=N`).
 */
export function useQueryPageState(key = 'page'): [number, (page: number) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = Number.parseInt(searchParams.get(key) || '1', 10);
  const currentPage = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;

  const setCurrentPage = useCallback(
    (nextPage: number) => {
      const safePage = Math.max(1, Math.floor(nextPage));
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (safePage <= 1) {
            next.delete(key);
          } else {
            next.set(key, String(safePage));
          }
          return next;
        },
        { replace: true }
      );
    },
    [key, setSearchParams]
  );

  return [currentPage, setCurrentPage];
}

/**
 * Persiste un estado serializable en `sessionStorage` para sobrevivir recargas
 * dentro de la misma pestaña (ideal para borradores de formularios).
 */
export function useSessionState<T>(
  storageKey: string,
  initialValue: T
): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw !== null) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // Ignora almacenamiento bloqueado o JSON inválido.
    }
    return initialValue;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignora cuota llena o modo privado estricto.
    }
  }, [storageKey, state]);

  const clearState = useCallback(() => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // Ignora errores de almacenamiento.
    }
  }, [storageKey]);

  return [state, setState, clearState];
}

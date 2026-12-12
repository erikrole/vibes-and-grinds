import { useEffect, useState } from 'react';

/**
 * Returns 'is-entering' for the first moment after mount, then ''.
 * Lists use it so rows rise in on arrival only; filtering and sorting stay immediate.
 */
export default function useEntrance(ms = 900) {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setEntering(false), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return entering ? 'is-entering' : '';
}

import { useEffect, useState } from 'react';

export const ROUTES = [
  { id: 'studi-kasus', label: 'Studi Kasus' },
  { id: 'eksperimen', label: 'Eksperimen' },
  { id: 'analisis', label: 'Analisis' },
  { id: 'dokumentasi', label: 'Dokumentasi' },
] as const;

export type RouteId = (typeof ROUTES)[number]['id'];

function parse(hash: string): RouteId {
  const id = hash.replace(/^#\/?/, '').split(/[/?#]/)[0];
  return (ROUTES.find((r) => r.id === id)?.id ?? 'studi-kasus') as RouteId;
}

/** Routing berbasis hash: tidak membutuhkan konfigurasi server pada hosting statis. */
export function useHashRoute(): [RouteId, (id: RouteId) => void] {
  const [route, setRoute] = useState<RouteId>(() => parse(typeof window !== 'undefined' ? window.location.hash : ''));
  useEffect(() => {
    const onChange = () => {
      setRoute(parse(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = (id: RouteId) => {
    window.location.hash = `/${id}`;
  };
  return [route, navigate];
}

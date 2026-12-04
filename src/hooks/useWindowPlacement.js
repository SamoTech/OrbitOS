import { useEffect } from 'react';

// Window geometry belongs to the individual renderer. Keep its latest value
// available to the preset picker without re-rendering the desktop on drag.
export default function useWindowPlacement({
  id,
  placement,
  registry,
  bounds,
  apply,
}) {
  useEffect(() => {
    if (placement) apply(placement);
  }, [placement, apply]);

  const { x, y } = bounds.position;
  const { width, height } = bounds.size;
  useEffect(() => {
    if (!registry) return undefined;
    registry.set(id, { position: { x, y }, size: { width, height } });
    return () => registry.delete(id);
  }, [registry, id, x, y, width, height]);
}

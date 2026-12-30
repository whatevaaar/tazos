// Safari requires requestPermission inside the gesture opening the inspector.
// Share a pending prompt across copies, but never attach to a closed inspector.
const permissions = new WeakMap();
const quarter = 90,
  radians = Math.PI / (2 * quarter);
export function followTilt(disc, change, host = window) {
  const orientation =
    /** @type {typeof DeviceOrientationEvent & {requestPermission?: () => Promise<string>}} */ (
      host.DeviceOrientationEvent
    );
  const listen = (event) => {
    const angle = host.screen?.orientation?.angle ?? host.orientation ?? 0;
    const sideways = Math.abs(angle) % (2 * quarter) === quarter;
    const degrees = sideways ? event.beta : event.gamma;
    if (!Number.isFinite(degrees)) return;
    const direction = sideways
      ? Math.sin(angle * radians)
      : Math.cos(angle * radians);
    change(direction * Math.sin(degrees * radians));
  };
  let active = true;
  const attach = () => {
    if (active && disc.isConnected)
      host.addEventListener("deviceorientation", listen);
  };
  const enable = () => {
    let permission = permissions.get(host);
    if (!permission) {
      try {
        permission = orientation.requestPermission().catch(() => {
          permissions.delete(host);
          return "unavailable";
        });
        permissions.set(host, permission);
      } catch {
        disc.addEventListener("click", enable, { once: true });
        return;
      }
    }
    void permission.then((status) => {
      if (status === "granted") attach();
      if (status === "unavailable" && active)
        disc.addEventListener("click", enable, { once: true });
    });
  };
  if (!orientation?.requestPermission) attach();
  else if (
    permissions.has(host) ||
    host.navigator?.userActivation?.isActive !== false
  )
    enable();
  else disc.addEventListener("click", enable, { once: true });
  return () => {
    active = false;
    disc.removeEventListener("click", enable);
    host.removeEventListener("deviceorientation", listen);
  };
}

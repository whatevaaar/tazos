import test from "node:test";
import assert from "node:assert/strict";
import { followTilt } from "../src/render/tilt.js";

function rig() {
  const host = new EventTarget(),
    disc = new EventTarget(),
    values = [];
  disc.isConnected = true;
  host.screen = { orientation: { angle: 0 } };
  const tilt = (gamma, beta = 0) =>
    host.dispatchEvent(
      Object.assign(new Event("deviceorientation"), { gamma, beta }),
    );
  return {
    host,
    disc,
    values,
    tilt,
    open: () => followTilt(disc, (x) => values.push(x), host),
  };
}
test("Aqua · cambia de sentido, respeta la rotación de pantalla y se desconecta", () => {
  const { host, open, tilt, values } = rig();
  const stop = open();
  tilt(null);
  tilt(-30);
  tilt(30);
  host.screen.orientation.angle = 90;
  tilt(0, 30);
  stop();
  tilt(90);
  assert.equal(values.length, 3);
  assert.ok(values[0] < 0);
  assert.equal(values[1], -values[0]);
  assert.equal(values[2], values[1]);
});
test("Aqua · el permiso se pide en un gesto y una vitrina cerrada no se reactiva", async () => {
  const { host, open, tilt, values, disc } = rig();
  let grant,
    calls = 0;
  host.navigator = { userActivation: { isActive: false } };
  host.DeviceOrientationEvent = {
    requestPermission() {
      calls++;
      return new Promise((resolve) => {
        grant = resolve;
      });
    },
  };
  const stop = open();
  assert.equal(calls, 0);
  disc.dispatchEvent(new Event("click"));
  assert.equal(calls, 1);
  stop();
  const close = open();
  grant("granted");
  await new Promise((resolve) => setImmediate(resolve));
  tilt(35);
  assert.equal(values.length, 1);
  assert.equal(calls, 1);
  close();
});

test("Aqua · al abrir desde un toque pide permiso inmediatamente y respeta el rechazo", async () => {
  const { followTilt: watch } = await import("../src/render/tilt.js?denied");
  const { host, disc, tilt, values } = rig();
  let calls = 0;
  host.navigator = { userActivation: { isActive: true } };
  host.DeviceOrientationEvent = {
    requestPermission() {
      calls++;
      return Promise.resolve("denied");
    },
  };
  const stop = watch(disc, (v) => values.push(v), host);
  assert.equal(calls, 1);
  await new Promise((resolve) => setImmediate(resolve));
  tilt(35);
  assert.equal(values.length, 0);
  stop();
});

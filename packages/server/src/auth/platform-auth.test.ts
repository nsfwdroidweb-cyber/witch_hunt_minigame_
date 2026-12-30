import { afterEach, describe, expect, it } from "vitest";
import { verifyPlatformSession } from "./platform-auth.js";
import { SessionService } from "./session-service.js";

describe("SessionService dev platform", () => {
  const savedFb = process.env.FB_APP_SECRET;
  const savedReddit = process.env.REDDIT_CLIENT_ID;

  afterEach(() => {
    if (savedFb === undefined) delete process.env.FB_APP_SECRET;
    else process.env.FB_APP_SECRET = savedFb;
    if (savedReddit === undefined) delete process.env.REDDIT_CLIENT_ID;
    else process.env.REDDIT_CLIENT_ID = savedReddit;
  });

  it("issues session token for dev platform", () => {
    const service = new SessionService("secret");
    const out = service.createSession({
      platform: "dev",
      displayName: "Pilgrim",
      playerId: "p1-test-user",
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.playerId).toBe("p1-test-user");
    const verified = service.verifySessionToken(out.sessionToken);
    expect(verified.ok).toBe(true);
  });

  it("returns 501 for facebook when FB_APP_SECRET unset", () => {
    delete process.env.FB_APP_SECRET;
    const service = new SessionService("secret");
    const out = service.createSession({
      platform: "facebook",
      platformToken: "opaque",
    });
    expect(out.ok).toBe(false);
    if (out.ok) return;
    expect(out.httpStatus).toBe(501);
  });

  it("allows web platform session in production", () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_DEV_PLATFORM_AUTH;
    const out = verifyPlatformSession({
      platform: "web",
      displayName: "Sky",
      playerId: "p1-browser-user",
    });
    if (prev === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prev;
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.identity.platform).toBe("web");
    expect(out.identity.playerId).toBe("p1-browser-user");
  });

  it("accepts dev-fb test token when FB_APP_SECRET=dev", () => {
    process.env.FB_APP_SECRET = "dev";
    const service = new SessionService("secret");
    const out = service.createSession({
      platform: "facebook",
      platformToken: "dev-fb:fb-user:FriendlyName",
    });
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.playerId).toBe("fb-user");
  });
});
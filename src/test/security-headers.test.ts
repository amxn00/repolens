import { describe, expect, it } from "vitest";
import { applySecurityHeaders } from "@/lib/security-headers";

describe("browser security headers", () => {
  it("adds the baseline headers without changing the response body or status", async () => {
    const response = new Response("hello", {
      status: 201,
      headers: { "content-type": "text/plain", "x-existing": "preserved" },
    });

    const secured = applySecurityHeaders(response);

    expect(secured.status).toBe(201);
    expect(secured.headers.get("content-type")).toBe("text/plain");
    expect(secured.headers.get("x-existing")).toBe("preserved");
    expect(await secured.text()).toBe("hello");
    expect(secured.headers.get("x-content-type-options")).toBe("nosniff");
    expect(secured.headers.get("x-frame-options")).toBe("DENY");
    expect(secured.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(secured.headers.get("permissions-policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(secured.headers.get("cross-origin-opener-policy")).toBe("same-origin-allow-popups");
    expect(secured.headers.get("strict-transport-security")).toBe("max-age=31536000");
  });

  it("does not overwrite headers explicitly set by the application", () => {
    const response = new Response(null, {
      headers: { "x-frame-options": "SAMEORIGIN" },
    });

    expect(applySecurityHeaders(response).headers.get("x-frame-options")).toBe("SAMEORIGIN");
  });
});

import { describe, expect, it } from "vitest";
import { handler } from "../netlify/functions/api";

describe("Netlify API Function", () => {
  it("serves the public system health procedure after Netlify's internal function prefix is removed", async () => {
    const input = JSON.stringify({
      0: { json: { timestamp: 1 } },
    });

    const response = await handler(
      {
        httpMethod: "GET",
        path: "/.netlify/functions/api/api/trpc/system.health",
        headers: { host: "proctorx.netlify.app" },
        multiValueHeaders: {},
        queryStringParameters: { batch: "1", input },
        multiValueQueryStringParameters: {},
        requestContext: {},
        resource: "/.netlify/functions/api/api/*",
        body: null,
        isBase64Encoded: false,
      } as never,
      {} as never
    );

    expect(response.statusCode).toBe(200);
    expect(response.headers?.["x-content-type-options"]).toBe("nosniff");
    expect(Number(response.headers?.["x-ratelimit-remaining"])).toBeGreaterThanOrEqual(0);
    expect(response.body).toContain('"ok":true');
    expect(response.body).toMatch(/"firebaseAdminConfigured":(?:true|false)/);
  });

  it("serves GET /api/health with live persistence status", async () => {
    const response = await handler(
      {
        httpMethod: "GET",
        path: "/.netlify/functions/api/api/health",
        headers: { host: "proctorx.netlify.app" },
        multiValueHeaders: {},
        queryStringParameters: {},
        multiValueQueryStringParameters: {},
        requestContext: {},
        resource: "/.netlify/functions/api/api/*",
        body: null,
        isBase64Encoded: false,
      } as never,
      {} as never
    );

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('"service":"proctorx"');
    expect(response.body).toContain('"ok":true');
  });
});

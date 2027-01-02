import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";

const host = process.env.ORION_BRIDGE_HOST ?? "127.0.0.1";
const port = Number(process.env.ORION_BRIDGE_PORT ?? "11435");
const ollamaUrl = (process.env.ORION_OLLAMA_UPSTREAM ?? "http://127.0.0.1:11434").replace(/\/+$/, "");
const token = process.env.ORION_LOCAL_BRIDGE_TOKEN;
const maxBodyBytes = 1024 * 1024;

if (!token || token.length < 32) {
  throw new Error("ORION_LOCAL_BRIDGE_TOKEN wajib diisi dengan token acak minimal 32 karakter.");
}
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("ORION_BRIDGE_PORT tidak valid.");
}

function authorized(value) {
  if (typeof value !== "string" || !value.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(value.slice(7));
  const expected = Buffer.from(token);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function sendJson(response, status, payload) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(payload));
}

const server = createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    return sendJson(response, 200, { service: "ORION local bridge", status: "ok" });
  }

  if (request.method !== "POST" || request.url !== "/api/chat") {
    return sendJson(response, 404, { error: "Not found" });
  }

  if (!authorized(request.headers.authorization)) {
    return sendJson(response, 401, { error: "Unauthorized" });
  }

  const contentType = request.headers["content-type"] ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return sendJson(response, 415, { error: "Content-Type must be application/json" });
  }

  const declaredLength = Number(request.headers["content-length"] ?? 0);
  if (declaredLength > maxBodyBytes) {
    request.resume();
    return sendJson(response, 413, { error: "Request body too large" });
  }

  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > maxBodyBytes) {
        sendJson(response, 413, { error: "Request body too large" });
        request.destroy();
        return;
      }
      chunks.push(chunk);
    }

    const body = Buffer.concat(chunks).toString("utf8");
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed.model !== "string" || !Array.isArray(parsed.messages)) {
      return sendJson(response, 400, { error: "Invalid Ollama chat payload" });
    }

    const upstream = await fetch(`${ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(125_000),
    });
    const result = await upstream.text();
    response.writeHead(upstream.status, {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    });
    response.end(result);
  } catch (error) {
    if (!response.headersSent) {
      sendJson(response, 502, {
        error: error instanceof Error && error.name === "TimeoutError"
          ? "Ollama upstream timed out"
          : "Ollama upstream is unavailable",
      });
    }
  }
});

server.listen(port, host, () => {
  console.log(`ORION local bridge listening on http://${host}:${port}`);
});

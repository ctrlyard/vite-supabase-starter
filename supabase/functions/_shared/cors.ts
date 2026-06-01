/**
 * Shared CORS + Response utilities for all Edge Functions.
 *
 * CORS: Restrict to known origins instead of wildcard "*".
 * Auth: verifyWebhookSecret() for cron/webhook-triggered functions.
 *
 * Usage in an edge function:
 *   import { getCorsHeaders, errorResponse, successResponse } from "../_shared/cors.ts"
 *
 *   // Handle preflight
 *   if (req.method === "OPTIONS") {
 *     return new Response("ok", { headers: getCorsHeaders(req) })
 *   }
 *   const corsHeaders = getCorsHeaders(req)
 *
 *   // Success
 *   return successResponse({ data: result }, corsHeaders)
 *
 *   // Error
 *   return errorResponse("Not found", 404, corsHeaders)
 */

// ── Configure your allowed origins here ───────────────────────────
// Add your production domain, staging domain, and local dev URLs.
const ALLOWED_ORIGINS = [
    "https://app.yourdomain.com",       // Production web
    "https://staging.yourdomain.com",   // Staging web
    "capacitor://localhost",             // iOS WKWebView (Capacitor)
    "https://localhost",                 // Android WebView (Capacitor)
    "http://localhost",                  // Local dev
    "http://localhost:5173",             // Vite dev server
];

/**
 * Build CORS headers scoped to the request's Origin.
 * Falls back to the primary production domain for unknown origins.
 */
export function getCorsHeaders(req: Request) {
    const origin = req.headers.get("Origin") || "";
    const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
    return {
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Headers":
            "authorization, x-client-info, apikey, content-type, x-request-id",
        "Vary": "Origin",
        // OWASP Security Headers
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
    };
}

/**
 * Verify the caller is a trusted internal source (for cron/webhook functions).
 *
 * Method 1 (preferred): x-webhook-secret header matching EDGE_FUNCTION_SECRET
 * Method 2 (fallback):  Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>
 *
 * Returns null if valid, or a 401 Response if invalid.
 */
export function verifyWebhookSecret(req: Request, corsHeaders: Record<string, string>): Response | null {
    const edgeSecret = Deno.env.get("EDGE_FUNCTION_SECRET");
    const providedSecret = req.headers.get("x-webhook-secret");
    if (edgeSecret && providedSecret === edgeSecret) {
        return null;
    }

    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const authHeader = req.headers.get("Authorization") || "";
    const bearerToken = authHeader.replace("Bearer ", "");
    if (serviceRoleKey && bearerToken === serviceRoleKey) {
        return null;
    }

    return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
}

// ── Request ID ────────────────────────────────────────

function generateRequestId(req?: Request): string {
    const clientId = req?.headers.get("x-request-id");
    if (clientId && clientId.length >= 8 && clientId.length <= 128) return clientId;
    return crypto.randomUUID();
}

function httpStatusToCode(status: number): string {
    switch (status) {
        case 400: return "BAD_REQUEST";
        case 401: return "UNAUTHORIZED";
        case 403: return "FORBIDDEN";
        case 404: return "NOT_FOUND";
        case 409: return "CONFLICT";
        case 429: return "RATE_LIMITED";
        default:  return "INTERNAL_ERROR";
    }
}

// ── Structured Response Helpers ───────────────────────

/**
 * Create a structured error response.
 * Shape: { error: string, code: string, request_id: string }
 *
 * Logs the real error server-side — returns only the safe message to the client.
 */
export function errorResponse(
    message: string,
    status: number,
    corsHeaders: Record<string, string>,
    opts?: { code?: string; cause?: unknown; req?: Request },
): Response {
    const requestId = generateRequestId(opts?.req);
    const code = opts?.code ?? httpStatusToCode(status);

    if (opts?.cause) {
        const causeMsg = opts.cause instanceof Error
            ? `${opts.cause.name}: ${opts.cause.message}`
            : String(opts.cause);
        console.error(`[${requestId}]`, causeMsg);
    }

    return new Response(
        JSON.stringify({ error: message, code, request_id: requestId }),
        { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
}

/** Create a JSON success response with CORS headers */
export function successResponse(
    body: unknown,
    corsHeaders: Record<string, string>,
    status = 200,
    opts?: { req?: Request },
): Response {
    const requestId = generateRequestId(opts?.req);
    const enriched = body && typeof body === "object" && !Array.isArray(body)
        ? { ...body, request_id: requestId }
        : { data: body, request_id: requestId };
    return new Response(JSON.stringify(enriched), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
}

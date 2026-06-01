/**
 * Per-user rate limiting for Edge Functions.
 *
 * Uses a Supabase table to track request counts per user per time window.
 * Requires the `rate_limits` table from the baseline migration.
 *
 * Usage:
 *   const rateLimitResponse = await checkRateLimit(userId, "ask-ai", 10, 60, corsHeaders)
 *   if (rateLimitResponse) return rateLimitResponse
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { errorResponse } from "./cors.ts"

/**
 * Check if a user has exceeded their rate limit.
 *
 * @param userId      The authenticated user's ID
 * @param action      A string identifying the action (e.g. "ask-ai", "send-email")
 * @param maxRequests Maximum requests allowed in the window
 * @param windowSecs  Time window in seconds
 * @param corsHeaders CORS headers to include in rate limit responses
 * @returns           A 429 Response if rate limited, null if allowed
 */
export async function checkRateLimit(
    userId: string,
    action: string,
    maxRequests: number,
    windowSecs: number,
    corsHeaders: Record<string, string>,
): Promise<Response | null> {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const windowStart = new Date(Date.now() - windowSecs * 1000).toISOString();

    const { count, error } = await supabase
        .from("rate_limits")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("action", action)
        .gte("created_at", windowStart);

    if (error) {
        console.error("[rate-limit] Error checking rate limit:", error);
        return null; // Fail open — don't block on rate limit table errors
    }

    if ((count ?? 0) >= maxRequests) {
        return errorResponse(
            `Rate limit exceeded. Max ${maxRequests} requests per ${windowSecs} seconds.`,
            429,
            corsHeaders,
            { code: "RATE_LIMITED" }
        );
    }

    // Record this request
    await supabase.from("rate_limits").insert({ user_id: userId, action });

    return null; // Allowed
}

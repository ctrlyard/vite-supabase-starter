/**
 * Example Edge Function — hello-world
 *
 * This is the standard 30-line skeleton for all edge functions.
 * Copy this and replace the handler logic.
 *
 * Standard pattern:
 *   1. Import shared utilities
 *   2. Handle CORS preflight (OPTIONS)
 *   3. Verify auth (JWT or webhook secret)
 *   4. Parse and validate input
 *   5. Run business logic
 *   6. Return structured response
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { getCorsHeaders, errorResponse, successResponse } from "../_shared/cors.ts"

Deno.serve(async (req) => {
    const corsHeaders = getCorsHeaders(req)

    // 1. Handle CORS preflight
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders })
    }

    try {
        // 2. Verify caller is authenticated
        const authHeader = req.headers.get("Authorization")
        if (!authHeader) {
            return errorResponse("Missing authorization header", 401, corsHeaders)
        }

        // 3. Create a Supabase client scoped to the caller's JWT
        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_ANON_KEY")!,
            { global: { headers: { Authorization: authHeader } } }
        )

        // 4. Get the authenticated user — never trust client-sent user IDs
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return errorResponse("Unauthorized", 401, corsHeaders)
        }

        // 5. Parse input
        const body = await req.json()
        const { message } = body

        if (!message || typeof message !== "string") {
            return errorResponse("message is required", 400, corsHeaders)
        }

        // 6. Run business logic
        const result = {
            reply: `Hello, ${user.email}! You said: ${message}`,
            user_id: user.id,
        }

        return successResponse(result, corsHeaders, 200, { req })

    } catch (err) {
        console.error("[hello-world] Unhandled error:", err)
        return errorResponse("Internal server error", 500, corsHeaders)
    }
})

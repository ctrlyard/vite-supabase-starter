import { supabase } from "@/lib/supabase"
import { T } from "@/lib/constants"
import { toAppError } from "@/lib/handleError"

export interface Profile {
    id: string
    created_at: string
    updated_at: string
    full_name: string | null
    avatar_url: string | null
    email: string | null
}

/**
 * Fetch a single profile by user ID.
 * Returns null if not found.
 */
export async function fetchProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
        .from(T.profiles)
        .select("*")
        .eq("id", userId)
        .maybeSingle()

    if (error) throw toAppError(error)
    return data
}

/**
 * Update a user's profile fields.
 * Only pass the fields you want to update.
 */
export async function updateProfile(
    userId: string,
    updates: Partial<Pick<Profile, "full_name" | "avatar_url">>
): Promise<Profile> {
    const { data, error } = await supabase
        .from(T.profiles)
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .select()
        .single()

    if (error) throw toAppError(error)
    return data
}

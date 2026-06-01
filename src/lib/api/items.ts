/**
 * Example CRUD API module — copy this pattern for every table.
 *
 * Template for: items
 * Replace "Item", "items", "T.items" with your entity.
 */

import { supabase } from "@/lib/supabase"
import { T } from "@/lib/constants"
import { toAppError } from "@/lib/handleError"

export interface Item {
    id: string
    org_id: string
    created_at: string
    updated_at: string
    title: string
    description: string | null
    status: "active" | "inactive"
    created_by: string
}

export type CreateItemInput = Pick<Item, "title" | "description">
export type UpdateItemInput = Partial<Pick<Item, "title" | "description" | "status">>

/**
 * Fetch paginated items for an organization.
 * Used with usePaginatedQuery:
 *   usePaginatedQuery(useCallback((from, to) => fetchItems(orgId, from, to), [orgId]))
 */
export async function fetchItems(
    orgId: string,
    from: number,
    to: number
): Promise<Item[]> {
    const { data, error } = await supabase
        .from(T.items)
        .select("*")
        .eq("org_id", orgId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .range(from, to)

    if (error) throw toAppError(error)
    return data ?? []
}

/**
 * Fetch a single item by ID.
 */
export async function fetchItem(id: string): Promise<Item | null> {
    const { data, error } = await supabase
        .from(T.items)
        .select("*")
        .eq("id", id)
        .maybeSingle()

    if (error) throw toAppError(error)
    return data
}

/**
 * Create a new item.
 */
export async function createItem(
    orgId: string,
    input: CreateItemInput
): Promise<Item> {
    const { data, error } = await supabase
        .from(T.items)
        .insert({ ...input, org_id: orgId })
        .select()
        .single()

    if (error) throw toAppError(error)
    return data
}

/**
 * Update an existing item.
 */
export async function updateItem(
    id: string,
    updates: UpdateItemInput
): Promise<Item> {
    const { data, error } = await supabase
        .from(T.items)
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single()

    if (error) throw toAppError(error)
    return data
}

/**
 * Soft-delete an item (sets status to 'inactive').
 * Prefer soft deletes over hard deletes — keeps audit trails intact.
 */
export async function deleteItem(id: string): Promise<void> {
    const { error } = await supabase
        .from(T.items)
        .update({ status: "inactive", updated_at: new Date().toISOString() })
        .eq("id", id)

    if (error) throw toAppError(error)
}

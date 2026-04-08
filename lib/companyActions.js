import { supabase } from '@/lib/supabase'

/** Fetch all company pages, newest first */
export async function getCompanyPages() {
  const { data, error } = await supabase
    .from('companypages')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/** Fetch a single company page by id */
export async function getCompanyPageById(id) {
  const { data, error } = await supabase
    .from('companypages')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

/**
 * Create a new company page
 * @param {object} payload - form data
 * @param {string} createdBy - user id of the creator
 */
export async function createCompanyPage(payload, createdBy) {
  const { data, error } = await supabase
    .from('companypages')
    .insert([{ ...payload, created_by: createdBy }])
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Update an existing company page
 * @param {string} id - company page uuid
 * @param {object} payload - updated fields
 */
export async function updateCompanyPage(id, payload) {
  const { data, error } = await supabase
    .from('companypages')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete a company page by id
 * @param {string} id - company page uuid
 */
export async function deleteCompanyPage(id) {
  const { error } = await supabase
    .from('companypages')
    .delete()
    .eq('id', id)

  if (error) throw error
  return true
}

/**
 * Search company pages by name or industry
 * @param {string} query
 */
export async function searchCompanyPages(query) {
  const { data, error } = await supabase
    .from('companypages')
    .select('*')
    .or(`name.ilike.%${query}%,industry.ilike.%${query}%,headquarters.ilike.%${query}%`)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}
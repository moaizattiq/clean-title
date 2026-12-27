/** Safe for the browser. The publishable key can only sign people in, because no table allows it any access. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const NAME_COOKIE = "reviewer_name";

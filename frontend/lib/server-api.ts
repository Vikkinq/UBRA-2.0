/** Laravel API base for server-side and proxy fetches (not exposed to the browser). */
export function serverApiFetchBase(): string {
  return process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_FETCH ?? "";
}
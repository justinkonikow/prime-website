// PropTx IDX agreement 6.3(b): at most 100 listings per inquiry, including pages.
export const MAX_SEARCH_RESULTS = 100;
export const SEARCH_PAGE_SIZE = 24;
export const MAX_SEARCH_PAGE = Math.ceil(MAX_SEARCH_RESULTS / SEARCH_PAGE_SIZE);
export function normalizeSearchPage(value) {
  return Math.max(1, Math.min(MAX_SEARCH_PAGE, Math.floor(Number(value)) || 1));
}

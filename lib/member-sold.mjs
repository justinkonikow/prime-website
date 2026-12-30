import { searchMemberSold, soldFeedForEnv } from './sold-search.mjs';

export async function memberSoldResult(query, session, env = process.env) {
  const feed = soldFeedForEnv(env);
  const result = await searchMemberSold(query, {
    session,
    now: Date.now(),
    fetchPage: feed.fetchPage,
    today: feed.today,
  });
  return { mode: feed.mode, result };
}

export function publicSoldResult(result) {
  const { displayable, ...rest } = result;
  return rest;
}

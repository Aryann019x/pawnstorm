export const START_RATING = 800;

export function expectedScore(playerRating: number, opponentRating: number): number {
  return 1 / (1 + 10 ** ((opponentRating - playerRating) / 400));
}

export function kFactor(gamesPlayed: number): number {
  if (gamesPlayed < 30) return 32;
  if (gamesPlayed < 100) return 24;
  return 16;
}

export function ratingChange(
  playerRating: number,
  opponentRating: number,
  score: number,
  gamesPlayed: number,
): number {
  const expected = expectedScore(playerRating, opponentRating);
  const raw = kFactor(gamesPlayed) * (score - expected);
  const rounded = Math.round(raw);

  if (rounded === 0) {
    if (score === 1) return 1;
    if (score === 0) return -1;
  }

  return rounded;
}

export function clampRating(rating: number): number {
  return Math.min(3000, Math.max(100, rating));
}

// Universal standings calculator used when a multiplayer player leaves mid-game
// Determines the winner by highest points (score) and tie-breaks by remaining lives.

export function computeForfeitStandings(game, players = [], state = null) {
  const safePlayers = Array.isArray(players) ? players : [];

  const rows = safePlayers.map((p, idx) => {
    const connected = p.isBot ? true : p.connected !== false;
    let score = 0;
    let lives = null;
    let label = null;

    if (state) {
      // Explicit scores arrays used by many games
      if (Array.isArray(state.scores) && typeof state.scores[idx] === 'number') {
        score = state.scores[idx];
      }

      // Game-specific scoring & lives
      if (game === 'ludo' && state.tokens) {
        const toks = Array.isArray(state.tokens[idx]) ? state.tokens[idx] : [];
        let progress = 0;
        let home = 0;
        for (const t of toks) {
          if (t === 57) {
            home += 1;
            progress += 60;
          } else if (t >= 0) {
            progress += t + 1;
          }
        }
        score = progress + home * 40;
        lives = Array.isArray(state.lives) ? Number(state.lives[idx] ?? 3) : 3;
        label = `${score} pts • ${lives}❤️`;
      } else if (game === 'saapsidi') {
        const pos = Array.isArray(state.positions) ? Number(state.positions[idx] ?? 1) : 1;
        score = pos;
        lives = Array.isArray(state.lives) ? Number(state.lives[idx] ?? 3) : 3;
        label = `Tile ${pos} • ${lives}❤️`;
      } else if (game === 'parchi4') {
        label = `${score} pts`;
      } else if (game === 'business' && Array.isArray(state.cash)) {
        const cash = Number(state.cash[idx] ?? 0);
        const propVal = Array.isArray(state.tiles)
          ? state.tiles.reduce((acc, t) => {
              if (t && t.owner === idx) {
                return acc + Number(t.price || 0) + Number(t.houses || 0) * Number(t.houseCost || 0);
              }
              return acc;
            }, 0)
          : 0;
        score = cash + propVal;
        lives = Array.isArray(state.bankrupt) ? (state.bankrupt[idx] ? 0 : 1) : 1;
        label = `₹${score}`;
      } else if (game === 'uno' && Array.isArray(state.hands)) {
        const left = Array.isArray(state.hands[idx]) ? state.hands[idx].length : 0;
        // Fewer cards left = higher score
        score = Math.max(0, 100 - left * 10) + (Array.isArray(state.scores) ? Number(state.scores[idx] || 0) : 0);
        label = `${left} cards left`;
      } else if (game === 'bingo' && Array.isArray(state.lines)) {
        score = Number(state.lines[idx] ?? 0);
        label = `${score}/5 lines`;
      } else if (game === 'atlas') {
        lives = Array.isArray(state.lives) ? Number(state.lives[idx] ?? 3) : 3;
        label = `${score} pts • ${lives}❤️`;
      } else if (game === 'rps') {
        lives = Array.isArray(state.lives) ? Number(state.lives[idx] ?? 3) : 3;
        label = `${score} pts • ${lives}❤️`;
      } else if (game === 'chess') {
        // Count material value remaining on board
        const matVals = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
        const side = idx === 0 ? 'w' : 'b';
        let mat = 0;
        if (Array.isArray(state.board)) {
          for (const row of state.board) {
            if (!Array.isArray(row)) continue;
            for (const cell of row) {
              if (cell && cell[0] === side) mat += matVals[cell[1]] || 0;
            }
          }
        }
        score = mat;
        label = `${mat} material`;
      } else if (game === 'carrom') {
        label = `${score} pts`;
      } else if (game === 'dotsboxes' && Array.isArray(state.scores)) {
        label = `${score} boxes`;
      } else if (game === 'memory' && Array.isArray(state.scores)) {
        label = `${score} pairs`;
      } else {
        label = `${score} pts`;
      }
    } else {
      label = '0 pts';
    }

    return {
      ...p,
      connected,
      score,
      lives: lives ?? 0,
      hasLives: lives !== null,
      scoreLabel: connected ? (label || `${score} pts`) : 'Left',
    };
  });

  const sorted = [...rows].sort((a, b) => {
    // Connected players always beat disconnected/left players
    if (a.connected !== b.connected) return a.connected ? -1 : 1;
    // Higher score wins first
    if (b.score !== a.score) return b.score - a.score;
    // Tie-break: more lives wins
    if (b.lives !== a.lives) return b.lives - a.lives;
    // Prefer human over bot
    if (Boolean(a.isBot) !== Boolean(b.isBot)) return a.isBot ? 1 : -1;
    return 0;
  });

  const winner = sorted[0] || null;
  return { winner, standings: sorted };
}

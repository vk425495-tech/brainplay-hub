import React, { useState, useEffect } from 'react';
import { Lightbulb, Undo2 } from 'lucide-react';
import ParchiCharacter from '../components/ParchiCharacter';
import WinnerOverlay from '../components/WinnerOverlay';
import AdSlot from '../components/AdSlot';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const PIECE_GLYPH = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

const PIECE_HELP = {
  K: 'King (राजा): Moves 1 step in any direction. Keep him safe!',
  Q: 'Queen (रानी): Moves straight or diagonal any steps!',
  R: 'Rook (हाथी): Moves straight up, down, left, or right!',
  B: 'Bishop (ऊँट): Moves diagonally on its colour!',
  N: 'Knight (घोड़ा): Jumps in an L-shape over other pieces!',
  P: 'Pawn (सिपाही): Moves forward 1 step (or 2 on first move), captures diagonally!',
};

const PIECE_VAL = { P: 10, N: 30, B: 30, R: 50, Q: 90, K: 900 };

function initBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    b[0][c] = `b${back[c]}`;
    b[1][c] = 'bP';
    b[6][c] = 'wP';
    b[7][c] = `w${back[c]}`;
  }
  return b;
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function pseudoMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const color = piece[0];
  const type = piece[1];
  const moves = [];

  const slide = (dirs) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push([nr, nc]);
        } else {
          if (target[0] !== color) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push([r + dir * 2, c]);
      }
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc][0] !== color) {
        moves.push([nr, nc]);
      }
    }
  } else if (type === 'N') {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc][0] !== color)) {
        moves.push([nr, nc]);
      }
    }
  } else if (type === 'B') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
  } else if (type === 'R') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (type === 'Q') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]);
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc][0] !== color)) {
          moves.push([nr, nc]);
        }
      }
    }
  }
  return moves;
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === `${color}K`) return [r, c];
    }
  }
  return null;
}

function isInCheck(board, color) {
  const kPos = findKing(board, color);
  if (!kPos) return false;
  const opp = color === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c][0] === opp) {
        if (pseudoMoves(board, r, c).some(([mr, mc]) => mr === kPos[0] && mc === kPos[1])) {
          return true;
        }
      }
    }
  }
  return false;
}

function applyMove(board, fr, fc, tr, tc) {
  const nb = board.map((row) => [...row]);
  const piece = nb[fr][fc];
  nb[fr][fc] = null;
  if (piece === 'wP' && tr === 0) nb[tr][tc] = 'wQ';
  else if (piece === 'bP' && tr === 7) nb[tr][tc] = 'bQ';
  else nb[tr][tc] = piece;
  return nb;
}

function legalMovesForSquare(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const color = piece[0];
  return pseudoMoves(board, r, c).filter(([tr, tc]) => {
    const nb = applyMove(board, r, c, tr, tc);
    return !isInCheck(nb, color);
  });
}

function allLegalMoves(board, color) {
  const list = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c][0] === color) {
        for (const [tr, tc] of legalMovesForSquare(board, r, c)) {
          list.push({ fr: r, fc: c, tr, tc, capture: board[tr][tc] });
        }
      }
    }
  }
  return list;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
function sqName(r, c) {
  return `${FILES[c]}${8 - r}`;
}

const CHESS_TURN_SEC = 60;

export function createInitialChessState(players) {
  const startBoard = initBoard();
  return {
    board: startBoard,
    turn: 'w',
    lastMove: null,
    captured: { w: [], b: [] },
    scores: [0, 0],
    winnerIdx: null,
    status: 'playing',
    message: `${players[0]?.name || 'White'} ki baari! Piece tap karke move karein.`,
    history: [], // max 3 previous undo snapshots
    recentMoves: [], // max 3 latest move labels
    moveLog: [
      { step: 0, label: 'Game Start', board: startBoard.map((r) => [...r]), lastMove: null },
    ],
    totalSteps: 0,
    seq: 1,
  };
}

export default function KidsChess({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialChessState(players));
  const [selected, setSelected] = useState(null);
  const [hintMove, setHintMove] = useState(null);
  const [reviewIdx, setReviewIdx] = useState(null); // null = live, number = index in moveLog
  const [timeLeft, setTimeLeft] = useState(CHESS_TURN_SEC);
  const stateRef = React.useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (mode === 'online' && remoteState && remoteState.seq > (stateRef.current?.seq || 0)) {
      setState(remoteState);
      setSelected(null);
      setHintMove(null);
      setReviewIdx(null);
    }
  }, [remoteState]);

  // Reset 60s timer on every new turn / move
  useEffect(() => {
    setTimeLeft(CHESS_TURN_SEC);
  }, [state.turn, state.seq, state.status]);

  const turnSeat = state.turn === 'w' ? 0 : 1;
  const activePlayer = players[turnSeat];
  const isMyTurn = mode === 'online' ? activePlayer?.id === youId : !activePlayer?.isBot;

  const commitState = (next) => {
    const stamped = { ...next, seq: (stateRef.current?.seq || 0) + 1 };
    stateRef.current = stamped;
    setState(stamped);
    setSelected(null);
    setHintMove(null);
    setReviewIdx(null);
    if (mode === 'online' && onSyncState) onSyncState(stamped);
    if (stamped.winnerIdx !== null && stamped.status === 'checkmate') {
      sfx.win();
      launchConfetti(60);
      if (onGameFinish) {
        onGameFinish(players[stamped.winnerIdx], stamped.scores[stamped.winnerIdx] + 400, 'chess');
      }
    }
  };

  const makeMove = (fr, fc, tr, tc, isTimeoutAuto = false) => {
    const snap = stateRef.current;
    const movingPiece = snap.board[fr][fc];
    if (!movingPiece) return;
    const capturedPiece = snap.board[tr][tc];
    const nb = applyMove(snap.board, fr, fc, tr, tc);
    const curTurnSeat = snap.turn === 'w' ? 0 : 1;
    const curPlayer = players[curTurnSeat];
    const nextColor = snap.turn === 'w' ? 'b' : 'w';
    const nextSeat = nextColor === 'w' ? 0 : 1;

    const captured = {
      w: [...snap.captured.w],
      b: [...snap.captured.b],
    };
    const scores = [...snap.scores];

    if (capturedPiece) {
      captured[snap.turn].push(capturedPiece);
      scores[curTurnSeat] += (PIECE_VAL[capturedPiece[1]] || 10) * 2;
      sfx.capture();
    } else {
      sfx.move();
    }

    const oppMoves = allLegalMoves(nb, nextColor);
    const oppCheck = isInCheck(nb, nextColor);

    let status = 'playing';
    let winnerIdx = null;
    let msg = isTimeoutAuto
      ? `⏱ Time up! ${curPlayer?.name} ka auto-move hua. Ab ${players[nextSeat]?.name} ki baari!`
      : `${players[nextSeat]?.name} (${nextColor === 'w' ? 'White' : 'Dark'}) ki baari!`;

    if (oppMoves.length === 0) {
      if (oppCheck) {
        status = 'checkmate';
        winnerIdx = curTurnSeat;
        msg = `👑 CHECKMATE! ${curPlayer?.name} jeet gaya!`;
      } else {
        status = 'stalemate';
        msg = '🤝 Stalemate! Match draw ho gaya!';
      }
    } else if (oppCheck) {
      msg = `⚠️ CHECK! ${players[nextSeat]?.name}, apne Raja ko bachao!`;
    }

    const moveLabel = `${curPlayer?.name} ${PIECE_GLYPH[movingPiece]} ${sqName(fr, fc)} → ${sqName(tr, tc)}${capturedPiece ? ` ×${PIECE_GLYPH[capturedPiece]}` : ''}`;
    const recentMoves = [moveLabel, ...(snap.recentMoves || [])].slice(0, 3);
    const nextStepNum = (snap.totalSteps || 0) + 1;
    const baseLog = Array.isArray(snap.moveLog) && snap.moveLog.length > 0
      ? snap.moveLog
      : [{ step: 0, label: 'Game Start', board: initBoard(), lastMove: null }];
    const moveLog = [
      ...baseLog,
      {
        step: nextStepNum,
        label: moveLabel,
        board: nb.map((row) => [...row]),
        lastMove: { fr, fc, tr, tc },
      },
    ].slice(-41);

    // Save snapshot for Back/Undo (strictly capped at last 3 moves).
    // In vs Bot mode, save only before human moves so Back returns cleanly to the player's turn.
    const shouldSaveSnapshot = mode !== 'bot' || !curPlayer?.isBot;
    const history = shouldSaveSnapshot
      ? [
          ...(snap.history || []),
          {
            board: snap.board.map((row) => [...row]),
            turn: snap.turn,
            lastMove: snap.lastMove,
            captured: { w: [...snap.captured.w], b: [...snap.captured.b] },
            scores: [...snap.scores],
            winnerIdx: snap.winnerIdx,
            status: snap.status,
            recentMoves: [...(snap.recentMoves || [])],
            moveLog: baseLog.map((e) => ({ ...e })),
            totalSteps: snap.totalSteps || 0,
          },
        ].slice(-3)
      : [...(snap.history || [])];

    commitState({
      ...snap,
      board: nb,
      turn: nextColor,
      lastMove: { fr, fc, tr, tc },
      captured,
      scores,
      status,
      winnerIdx,
      history,
      recentMoves,
      moveLog,
      totalSteps: nextStepNum,
      message: msg,
    });
  };

  const handleUndo = () => {
    const history = state.history || [];
    if (history.length === 0) return;
    sfx.tap();
    const prev = history[history.length - 1];
    const remaining = history.slice(0, -1);
    const turnName = players[prev.turn === 'w' ? 0 : 1]?.name || 'Player';
    commitState({
      ...state,
      ...prev,
      history: remaining,
      message: `↩️ Pichle move par wapas aa gaye! ${turnName} ki baari (${remaining.length}/3 back baaki).`,
    });
  };

  // 1-minute (60s) countdown timer per Chess turn
  useEffect(() => {
    if (state.status !== 'playing') return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [state.turn, state.seq, state.status]);

  // Trigger safe auto-move if 60s expires (so game never freezes)
  useEffect(() => {
    if (state.status !== 'playing' || timeLeft > 0) return;
    const canAct = mode === 'online' ? isMyTurn : !activePlayer?.isBot;
    if (!canAct) return;
    const moves = allLegalMoves(stateRef.current.board, stateRef.current.turn);
    if (moves.length === 0) return;
    moves.sort((a, b) => (b.capture ? PIECE_VAL[b.capture[1]] : 0) - (a.capture ? PIECE_VAL[a.capture[1]] : 0));
    const pick = moves[0];
    makeMove(pick.fr, pick.fc, pick.tr, pick.tc, true);
  }, [timeLeft, state.status]);

  useEffect(() => {
    if (state.status !== 'playing') return;
    if (!activePlayer?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const timer = setTimeout(() => {
      const moves = allLegalMoves(state.board, state.turn);
      if (moves.length === 0) return;
      let bestScore = -999;
      let candidates = [];
      moves.forEach((m) => {
        let sc = m.capture ? PIECE_VAL[m.capture[1]] || 10 : 0;
        if (m.tr >= 2 && m.tr <= 5 && m.tc >= 2 && m.tc <= 5) sc += 3;
        if (sc > bestScore) {
          bestScore = sc;
          candidates = [m];
        } else if (sc === bestScore) {
          candidates.push(m);
        }
      });
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      makeMove(pick.fr, pick.fc, pick.tr, pick.tc);
    }, 650);

    return () => clearTimeout(timer);
  }, [state.turn, state.status]);

  const legalForSelected = selected ? legalMovesForSquare(state.board, selected[0], selected[1]) : [];

  const moveLog = Array.isArray(state.moveLog) && state.moveLog.length > 0
    ? state.moveLog
    : [{ step: 0, label: 'Game Start', board: state.board, lastMove: state.lastMove }];
  const maxLogIdx = moveLog.length - 1;
  const isReviewing = reviewIdx !== null && reviewIdx >= 0 && reviewIdx < maxLogIdx;
  const activeLogEntry = isReviewing ? moveLog[reviewIdx] : moveLog[maxLogIdx];
  const displayBoard = isReviewing ? activeLogEntry.board : state.board;
  const displayLastMove = isReviewing ? activeLogEntry.lastMove : state.lastMove;
  const formatClock = (sec) => {
    const s = Math.max(0, sec);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  const handleSquareClick = (r, c) => {
    if (isReviewing) {
      setReviewIdx(null);
      return;
    }
    if (state.status !== 'playing' || !isMyTurn) return;
    const piece = state.board[r][c];

    if (selected) {
      const isLegal = legalForSelected.some(([mr, mc]) => mr === r && mc === c);
      if (isLegal) {
        makeMove(selected[0], selected[1], r, c);
        return;
      }
      if (selected[0] === r && selected[1] === c) {
        setSelected(null);
        return;
      }
    }

    if (piece && piece[0] === state.turn) {
      sfx.tap();
      setSelected([r, c]);
    }
  };

  const showHint = () => {
    if (!isMyTurn || state.status !== 'playing' || isReviewing) return;
    sfx.tap();
    const moves = allLegalMoves(state.board, state.turn);
    if (moves.length > 0) {
      moves.sort((a, b) => (b.capture ? PIECE_VAL[b.capture[1]] : 0) - (a.capture ? PIECE_VAL[a.capture[1]] : 0));
      setHintMove(moves[0]);
      setSelected([moves[0].fr, moves[0].fc]);
    }
  };

  const checkKing = isInCheck(displayBoard, state.turn) ? findKing(displayBoard, state.turn) : null;
  const selectedPiece = selected && !isReviewing ? state.board[selected[0]][selected[1]] : null;

  const standings = players.map((p, idx) => ({
    ...p,
    score: state.scores[idx],
    scoreLabel: `${state.scores[idx]} pts`,
  })).sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen">
      <div className="game-topbar">
        <div className="turn-banner" style={{ background: turnSeat === 0 ? '#6C3BFF' : '#211A4D' }}>
          <span>{activePlayer?.name} ({state.turn === 'w' ? 'White' : 'Dark'})</span>
        </div>
        {state.status === 'playing' && (
          <div className={`turn-timer-pill ${timeLeft <= 10 ? 'urgent' : ''}`}>
            ⏱ {formatClock(timeLeft)}
          </div>
        )}
        <div className="status-toast">{state.message}</div>
        <button className="btn-ghost" onClick={onExit}>Exit</button>
      </div>

      <div className="chess-layout">
        {(() => {
          const flipBoard = mode === 'online' && players[1]?.id === youId;
          const topIdx = flipBoard ? 0 : 1;
          const botIdx = flipBoard ? 1 : 0;
          const rowOrder = flipBoard ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
          const colOrder = flipBoard ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
          const renderChessSeat = (idx, pos) => {
            const p = players[idx];
            if (!p) return null;
            const colorKey = idx === 0 ? 'w' : 'b';
            const colorLabel = idx === 0 ? 'White' : 'Dark';
            const isMe = mode === 'online' && p.id === youId;
            return (
              <div className={`chess-seat-bar ${pos}`}>
                <ParchiCharacter
                  seatIdx={idx}
                  name={isMe ? `${p.name} (Aap)` : p.name}
                  isBot={p.isBot}
                  accentColor={idx === 0 ? '#6C3BFF' : '#334155'}
                  subLabel={`${colorLabel} • ${state.scores[idx]}p`}
                  active={state.status === 'playing' && turnSeat === idx}
                  mood={
                    state.status === 'checkmate'
                      ? state.winnerIdx === idx
                        ? 'happy'
                        : 'sad'
                      : !isReviewing && checkKing && state.turn === colorKey
                        ? 'shock'
                        : null
                  }
                  speech={
                    state.status === 'checkmate' && state.winnerIdx === idx
                      ? 'चेकमेट! 🏆'
                      : !isReviewing && checkKing && state.turn === colorKey
                        ? 'चेक! ⚠️'
                        : state.status === 'playing' && turnSeat === idx
                          ? 'मेरी बारी!'
                          : null
                  }
                  size="sm"
                />
              </div>
            );
          };

          return (
            <div className="board-with-seats">
              {renderChessSeat(topIdx, 'top')}

              {state.status === 'playing' && (
                <div className="turn-timer-track chess-track">
                  <div
                    className={`turn-timer-fill ${timeLeft <= 10 ? 'urgent' : ''}`}
                    style={{ width: `${Math.max(0, (timeLeft / CHESS_TURN_SEC) * 100)}%` }}
                  />
                </div>
              )}

              <div className={`chess-board ${isReviewing ? 'review-mode' : ''}`}>
                {rowOrder.map((r) =>
                  colOrder.map((c) => {
                    const piece = displayBoard[r][c];
                    const isLight = (r + c) % 2 === 0;
                    const isSel = !isReviewing && selected && selected[0] === r && selected[1] === c;
                    const isLegal = !isReviewing && legalForSelected.some(([mr, mc]) => mr === r && mc === c);
                    const isCap = isLegal && Boolean(piece);
                    const isLast =
                      displayLastMove &&
                      ((displayLastMove.fr === r && displayLastMove.fc === c) ||
                        (displayLastMove.tr === r && displayLastMove.tc === c));
                    const isCheckSq = !isReviewing && checkKing && checkKing[0] === r && checkKing[1] === c;
                    const isHint =
                      !isReviewing &&
                      hintMove &&
                      ((hintMove.fr === r && hintMove.fc === c) || (hintMove.tr === r && hintMove.tc === c));

                    return (
                      <div
                        key={`${r}-${c}`}
                        className={`chess-sq ${isLight ? 'light' : 'dark'} ${isSel ? 'selected' : ''} ${isLast ? 'last' : ''} ${isCheckSq ? 'check' : ''} ${isLegal ? (isCap ? 'capture' : 'legal') : ''}`}
                        style={isHint ? { boxShadow: 'inset 0 0 0 4px #10B981' } : undefined}
                        onClick={() => handleSquareClick(r, c)}
                      >
                        {piece && (
                          <span className={`chess-piece ${piece[0] === 'w' ? 'white' : 'black'}`}>
                            {PIECE_GLYPH[piece]}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Step Replay Bar (Prev / Next / Live) */}
              <div className="chess-step-bar">
                <button
                  type="button"
                  className="step-nav-btn"
                  disabled={moveLog.length <= 1 || (reviewIdx === 0)}
                  onClick={() => {
                    sfx.tap();
                    setReviewIdx((cur) => (cur === null ? Math.max(0, maxLogIdx - 1) : Math.max(0, cur - 1)));
                  }}
                >
                  ◀ Prev
                </button>
                <div className="step-nav-info">
                  <div className="step-nav-count">
                    {isReviewing ? `Replay Step ${activeLogEntry.step} / ${state.totalSteps || 0}` : `Step ${state.totalSteps || 0} (Live)`}
                  </div>
                  <div className="step-nav-label">{activeLogEntry?.label || 'Game Start'}</div>
                </div>
                {isReviewing ? (
                  <button
                    type="button"
                    className="step-nav-btn live-btn"
                    onClick={() => {
                      sfx.tap();
                      const nextIdx = reviewIdx + 1;
                      setReviewIdx(nextIdx >= maxLogIdx ? null : nextIdx);
                    }}
                  >
                    Next ▶
                  </button>
                ) : (
                  <button type="button" className="step-nav-btn" disabled>
                    Next ▶
                  </button>
                )}
              </div>

              {isReviewing && (
                <button
                  type="button"
                  className="step-live-jump"
                  onClick={() => {
                    sfx.tap();
                    setReviewIdx(null);
                  }}
                >
                  ↩ Wapas Live Board par jayein (apni chal chalein)
                </button>
              )}

              {renderChessSeat(botIdx, 'bottom')}
            </div>
          );
        })()}

        <div className="dice-panel">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              className="btn-amber"
              style={{ width: '100%', padding: '11px 10px', fontSize: '0.88rem' }}
              disabled={!isMyTurn || state.status !== 'playing'}
              onClick={showHint}
            >
              <Lightbulb size={16} /> Hint
            </button>
            <button
              className="btn-ghost"
              style={{ width: '100%', justifyContent: 'center', padding: '11px 10px', fontSize: '0.88rem' }}
              disabled={(state.history || []).length === 0}
              onClick={handleUndo}
              title="Pichle 3 move tak wapas jayein"
            >
              <Undo2 size={16} /> Back ({(state.history || []).length}/3)
            </button>
          </div>

          {selectedPiece && (
            <div style={{ background: '#F4F1FF', padding: '10px 12px', borderRadius: 14, fontSize: '0.84rem', fontWeight: 800, color: 'var(--primary)' }}>
              {PIECE_GLYPH[selectedPiece]} {PIECE_HELP[selectedPiece[1]]}
            </div>
          )}

          {hintMove && (
            <div style={{ background: '#E3FBF3', padding: '10px 12px', borderRadius: 14, fontSize: '0.84rem', fontWeight: 800, color: '#065F46' }}>
              🌟 Tip: Green highlighted piece ko move karein!
            </div>
          )}

          <div className="player-score-list">
            {players.map((p, idx) => {
              const col = idx === 0 ? 'w' : 'b';
              return (
                <div key={p.id} className={`player-row ${turnSeat === idx ? 'active' : ''}`}>
                  <div>
                    <div>{p.name} ({idx === 0 ? 'White' : 'Dark'})</div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.75 }}>
                      Captured: {state.captured[col].map((cp) => PIECE_GLYPH[cp]).join(' ') || '—'}
                    </div>
                  </div>
                  <span style={{ color: 'var(--primary)' }}>{state.scores[idx]}p</span>
                </div>
              );
            })}
          </div>

          <div className="move-history-box">
            <div className="move-history-title">↩ Last 3 Moves</div>
            {(state.recentMoves || []).length === 0 ? (
              <div className="move-history-empty">Abhi koi move nahi hua.</div>
            ) : (
              (state.recentMoves || []).slice(0, 3).map((mv, i) => (
                <div key={i} className="move-history-item">
                  <span>{i === 0 ? '•' : `${i + 1}.`}</span>
                  <span>{mv}</span>
                </div>
              ))
            )}
          </div>

          <AdSlot placement="footer" />
        </div>
      </div>

      {(state.status === 'checkmate' || state.status === 'stalemate') && (
        <WinnerOverlay
          title={state.status === 'checkmate' ? `${players[state.winnerIdx]?.name} Jeet Gaya!` : 'Match Draw!'}
          subtitle="Kids Chess Winner!"
          standings={standings}
          onPlayAgain={() => commitState(createInitialChessState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}

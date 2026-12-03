import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { PushableButton } from '../../components/PushableButton';
import { SceneCompanionSlot } from '../../components/SceneCompanionSlot';
import { pushNotification } from '../../core/notifications';
import type {
  ChessGameRecord,
  ChessMode,
  ChessMoveRecord,
  ChessPromotionPiece,
} from '../../core/types';
import { useCollection } from '../../core/useCollection';
import { ChessPieceIcon } from './ChessPieces';
import {
  applyMove,
  chooseAiMove,
  computeCapturedSummary,
  findKingSquare,
  formatMoveSan,
  formatPgn,
  getGameStatus,
  getLegalMoves,
  INITIAL_FEN,
  parseFen,
  replayMoves,
  squareToCoord,
  toFen,
} from './chessEngine';
import type { ChessColor, LegalMove } from './chessEngine';

const MODE_LABELS: Record<ChessMode, string> = {
  local: 'Haushalt (2 Personen)',
  'ai-easy': 'Gegen KI (Leicht)',
  'ai-medium': 'Gegen KI (Mittel)',
};

const PROMO_PIECES: readonly { type: ChessPromotionPiece; label: string }[] = [
  { type: 'q', label: 'Dame' },
  { type: 'r', label: 'Turm' },
  { type: 'b', label: 'Läufer' },
  { type: 'n', label: 'Springer' },
];

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function formatLastMoveLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

interface PendingPromotion {
  from: number;
  to: number;
  color: ChessColor;
}

export function ChessPage() {
  const { items: games, loading: gamesLoading, add, update } = useCollection('chessGames');
  const { items: members } = useCollection('members');

  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<PendingPromotion | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [copiedPgn, setCopiedPgn] = useState(false);

  const createdInitialRef = useRef(false);

  // Neuestes aktives Dauer-Brett auswählen
  const activeGame: ChessGameRecord | null = useMemo(() => {
    if (games.length === 0) return null;
    return [...games].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null;
  }, [games]);

  // Beim ersten Öffnen automatisch ein dauerhaftes Wohnzimmer-Brett anlegen
  useEffect(() => {
    if (gamesLoading || games.length > 0 || createdInitialRef.current) return;
    createdInitialRef.current = true;
    const nowIso = new Date().toISOString();
    void add({
      title: 'Wohnzimmer-Brett',
      mode: 'local',
      whiteName: members[0]?.name ?? 'Weiß',
      blackName: members[1]?.name ?? 'Schwarz',
      fen: INITIAL_FEN,
      moves: [],
      lastMoveAt: nowIso,
      note: '',
    });
  }, [gamesLoading, games.length, members, add]);

  const state = useMemo(
    () => (activeGame ? parseFen(activeGame.fen) : parseFen(INITIAL_FEN)),
    [activeGame],
  );
  const legalMoves = useMemo(() => getLegalMoves(state), [state]);
  const status = useMemo(() => getGameStatus(state), [state]);
  const captured = useMemo(() => computeCapturedSummary(state.board), [state.board]);

  const aiThinking = Boolean(
    activeGame && activeGame.mode !== 'local' && status.kind === 'playing' && state.turn === 'b',
  );
  const noteValue = noteDraft ?? activeGame?.note ?? '';

  const checkedKingSq = useMemo(() => {
    if (status.kind === 'checkmate') return findKingSquare(state.board, state.turn);
    if (status.kind === 'playing' && status.inCheck) return findKingSquare(state.board, state.turn);
    return -1;
  }, [status, state.board, state.turn]);

  const lastMove = activeGame?.moves[activeGame.moves.length - 1] ?? null;

  // Ziele für aktuell gewählte Figur (dedupliziert pro Zielfeld wegen Bauernumwandlung)
  const targetsForSelected = useMemo(() => {
    if (selectedSq === null) return new Map<number, LegalMove[]>();
    const map = new Map<number, LegalMove[]>();
    for (const move of legalMoves) {
      if (move.from !== selectedSq) continue;
      const list = map.get(move.to) ?? [];
      list.push(move);
      map.set(move.to, list);
    }
    return map;
  }, [selectedSq, legalMoves]);

  // KI-Zug automatisch ausführen, wenn KI-Modus aktiv und Schwarz am Zug ist
  useEffect(() => {
    if (!activeGame || !aiThinking) return;

    const difficulty = activeGame.mode === 'ai-medium' ? 'medium' : 'easy';
    const timer = window.setTimeout(() => {
      const currentState = parseFen(activeGame.fen);
      const allLegal = getLegalMoves(currentState);
      const aiMove = chooseAiMove(currentState, difficulty);
      if (!aiMove) return;

      const san = formatMoveSan(currentState, aiMove, allLegal);
      const nextState = applyMove(currentState, aiMove);
      const nowIso = new Date().toISOString();
      const moveRec: ChessMoveRecord = {
        from: aiMove.from,
        to: aiMove.to,
        san,
        promotion: aiMove.promotion,
        playedAt: nowIso,
      };
      void update(activeGame.id, {
        fen: toFen(nextState),
        moves: [...activeGame.moves, moveRec],
        lastMoveAt: nowIso,
      });
    }, 380);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeGame, aiThinking, update]);

  async function commitMove(move: LegalMove) {
    if (!activeGame) return;
    const san = formatMoveSan(state, move, legalMoves);
    const nextState = applyMove(state, move);
    const nowIso = new Date().toISOString();
    const moveRec: ChessMoveRecord = {
      from: move.from,
      to: move.to,
      san,
      promotion: move.promotion,
      playedAt: nowIso,
    };
    setSelectedSq(null);
    setPendingPromo(null);
    await update(activeGame.id, {
      fen: toFen(nextState),
      moves: [...activeGame.moves, moveRec],
      lastMoveAt: nowIso,
    });

    const nextStatus = getGameStatus(nextState);
    const moverName = state.turn === 'w' ? activeGame.whiteName : activeGame.blackName;
    const nextPlayerName = state.turn === 'w' ? activeGame.blackName : activeGame.whiteName;

    if (nextStatus.kind === 'checkmate') {
      void pushNotification({
        moduleId: 'chess',
        title: `Schachmatt! ${moverName} gewinnt`,
        detail: `Entscheidender Zug: ${san}`,
        severity: 'ok',
        actorName: moverName,
      });
    } else if (activeGame.mode === 'local') {
      void pushNotification({
        moduleId: 'chess',
        title: `Schach: ${moverName} spielte ${san}`,
        detail: `${nextPlayerName} ist jetzt am Zug.`,
        severity: 'info',
        actorName: moverName,
      });
    }
  }

  function handleSquareClick(sq: number) {
    if (!activeGame || status.kind !== 'playing' || aiThinking) return;
    if (activeGame.mode !== 'local' && state.turn === 'b') return;

    // 1. Wenn bereits eine Figur gewählt ist und das Ziel legal ist → Zug ausführen
    const candidateMoves = targetsForSelected.get(sq);
    if (candidateMoves && candidateMoves.length > 0) {
      if (candidateMoves.length > 1 && candidateMoves[0].promotion) {
        setPendingPromo({ from: candidateMoves[0].from, to: sq, color: state.turn });
        return;
      }
      void commitMove(candidateMoves[0]);
      return;
    }

    // 2. Eigene Figur auswählen oder abwählen
    const clickedPiece = state.board[sq];
    if (clickedPiece && clickedPiece.color === state.turn) {
      setSelectedSq((prev) => (prev === sq ? null : sq));
      setPendingPromo(null);
      return;
    }

    setSelectedSq(null);
    setPendingPromo(null);
  }

  function handlePromotionPick(promo: ChessPromotionPiece) {
    if (!pendingPromo) return;
    const match = legalMoves.find(
      (m) => m.from === pendingPromo.from && m.to === pendingPromo.to && m.promotion === promo,
    );
    if (match) {
      void commitMove(match);
    } else {
      setPendingPromo(null);
    }
  }

  async function handleUndo() {
    if (!activeGame || activeGame.moves.length === 0 || aiThinking) return;
    const stepBack =
      activeGame.mode !== 'local' && state.turn === 'w' && activeGame.moves.length >= 2 ? 2 : 1;
    const nextMoves = activeGame.moves.slice(0, -stepBack);
    const rebuilt = replayMoves(nextMoves);
    setSelectedSq(null);
    setPendingPromo(null);
    await update(activeGame.id, {
      fen: toFen(rebuilt),
      moves: nextMoves,
      lastMoveAt: nextMoves[nextMoves.length - 1]?.playedAt ?? new Date().toISOString(),
    });
  }

  async function handleNewGame() {
    if (!activeGame) return;
    const nowIso = new Date().toISOString();
    setSelectedSq(null);
    setPendingPromo(null);
    await update(activeGame.id, {
      fen: INITIAL_FEN,
      moves: [],
      lastMoveAt: nowIso,
    });
  }

  async function handleModeChange(nextMode: ChessMode) {
    if (!activeGame) return;
    const nextBlackName =
      nextMode === 'local'
        ? members[1]?.name ?? (activeGame.blackName.startsWith('KI') ? 'Schwarz' : activeGame.blackName)
        : nextMode === 'ai-medium'
          ? 'KI (Mittel)'
          : 'KI (Leicht)';
    await update(activeGame.id, { mode: nextMode, blackName: nextBlackName });
  }

  async function handleSaveNote(event: FormEvent) {
    event.preventDefault();
    if (!activeGame) return;
    await update(activeGame.id, { note: noteValue.trim() });
    setNoteDraft(null);
  }

  async function handleCopyPgn() {
    if (!activeGame) return;
    const pgn = formatPgn(activeGame.moves, activeGame.whiteName, activeGame.blackName);
    try {
      await navigator.clipboard.writeText(pgn);
      setCopiedPgn(true);
      window.setTimeout(() => setCopiedPgn(false), 1800);
    } catch {
      // Clipboard ggf. eingeschränkt
    }
  }

  // Reihenfolge der 64 Felder je nach Brett-Ausrichtung
  const displaySquares = useMemo(() => {
    const squares: number[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const boardRow = flipped ? 7 - r : r;
        const boardCol = flipped ? 7 - c : c;
        squares.push(boardRow * 8 + boardCol);
      }
    }
    return squares;
  }, [flipped]);

  const movePairs = useMemo(() => {
    const list = activeGame?.moves ?? [];
    const pairs: Array<{ num: number; white: ChessMoveRecord; black?: ChessMoveRecord }> = [];
    for (let i = 0; i < list.length; i += 2) {
      pairs.push({ num: Math.floor(i / 2) + 1, white: list[i], black: list[i + 1] });
    }
    return pairs;
  }, [activeGame]);

  const topColor: ChessColor = flipped ? 'w' : 'b';
  const bottomColor: ChessColor = flipped ? 'b' : 'w';

  function getPlayerName(color: ChessColor): string {
    if (!activeGame) return color === 'w' ? 'Weiß' : 'Schwarz';
    return color === 'w' ? activeGame.whiteName : activeGame.blackName;
  }

  function renderPlayerBar(color: ChessColor) {
    const isTurn = status.kind === 'playing' && state.turn === color;
    const capturedList = color === 'w' ? captured.byWhite : captured.byBlack;
    const advantage = color === 'w' ? captured.materialDiff : -captured.materialDiff;

    return (
      <div className={`chess-player-bar ${isTurn ? 'is-turn' : ''}`}>
        <div className="chess-player-identity">
          <span className={`chess-color-dot is-${color}`} aria-hidden="true" />
          <strong>{getPlayerName(color)}</strong>
          {isTurn && (
            <span className="badge badge-accent">
              {aiThinking && color === 'b' ? 'KI denkt …' : 'Am Zug'}
            </span>
          )}
        </div>
        <div className="chess-captured-row">
          {capturedList.map((pieceType, idx) => (
            <ChessPieceIcon
              key={`${pieceType}-${idx}`}
              color={color === 'w' ? 'b' : 'w'}
              type={pieceType}
              size={19}
            />
          ))}
          {advantage > 0 && <span className="mono chess-mat-adv">+{advantage}</span>}
        </div>
      </div>
    );
  }

  const statusText = useMemo(() => {
    if (status.kind === 'checkmate') {
      const winner = status.winner === 'w' ? activeGame?.whiteName ?? 'Weiß' : activeGame?.blackName ?? 'Schwarz';
      return `Schachmatt · ${winner} gewinnt!`;
    }
    if (status.kind === 'stalemate') return 'Patt · Unentschieden';
    if (status.kind === 'insufficient') return 'Remis · Zu wenig Material';
    if (status.kind === 'fifty-move') return 'Remis · 50-Züge-Regel';
    const turnName = state.turn === 'w' ? activeGame?.whiteName ?? 'Weiß' : activeGame?.blackName ?? 'Schwarz';
    return status.inCheck ? `Schach! ${turnName} ist am Zug` : `${turnName} ist am Zug`;
  }, [status, state.turn, activeGame]);

  const memberNames = useMemo(() => members.map((m) => m.name), [members]);

  return (
    <div className="stack-md">
      <header className="page-header">
        <div className="page-title-row">
          <div>
            <div className="page-eyebrow">Freizeit · Dauer-Brett</div>
            <h1>Schach</h1>
          </div>
          <SceneCompanionSlot slot="overviewHeader" size="md" />
        </div>
        <div className="toolbar">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setFlipped((f) => !f)}
          >
            <Icon name="refresh" size={15} />
            Brett drehen
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!activeGame || activeGame.moves.length === 0 || aiThinking}
            onClick={() => void handleUndo()}
          >
            <Icon name="chevronLeft" size={15} />
            Zurück
          </button>
          <PushableButton size="sm" onClick={() => void handleNewGame()}>
            <Icon name="plus" size={15} />
            Neue Partie
          </PushableButton>
        </div>
      </header>

      <div className="chess-layout">
        {/* Linke Spalte: 8×8-Brett inkl. Spielerleisten */}
        <section className="chess-board-column" aria-label="Schachbrett">
          {renderPlayerBar(topColor)}

          <div className="chess-board-wrap">
            <div className="chess-board" role="grid" aria-label="8 mal 8 Schachbrett">
              {displaySquares.map((sq, visualIdx) => {
                const boardRow = Math.floor(sq / 8);
                const boardCol = sq % 8;
                const isLight = (boardRow + boardCol) % 2 === 0;
                const piece = state.board[sq];
                const isSelected = selectedSq === sq;
                const isTarget = targetsForSelected.has(sq);
                const isLastFrom = lastMove?.from === sq;
                const isLastTo = lastMove?.to === sq;
                const isCheckedKing = checkedKingSq === sq;

                const showRank = visualIdx % 8 === 0;
                const showFile = visualIdx >= 56;
                const coord = squareToCoord(sq);

                const sqClasses = [
                  'chess-square',
                  isLight ? 'is-light' : 'is-dark',
                  isSelected ? 'is-selected' : '',
                  isLastFrom || isLastTo ? 'is-last-move' : '',
                  isCheckedKing ? 'is-check' : '',
                  isTarget ? (piece ? 'is-capture-target' : 'is-move-target') : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <button
                    key={sq}
                    type="button"
                    className={sqClasses}
                    aria-label={`${coord}${piece ? `, ${piece.color === 'w' ? 'Weiß' : 'Schwarz'} ${piece.type.toUpperCase()}` : ''}`}
                    onClick={() => handleSquareClick(sq)}
                  >
                    {showRank && <span className="chess-coord-rank mono">{8 - boardRow}</span>}
                    {showFile && <span className="chess-coord-file mono">{FILES[boardCol]}</span>}
                    {piece && <ChessPieceIcon color={piece.color} type={piece.type} size={42} />}
                    {isTarget && !piece && <span className="chess-target-dot" aria-hidden="true" />}
                    {isTarget && piece && <span className="chess-capture-ring" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            {pendingPromo && (
              <div className="chess-promo-overlay" role="dialog" aria-label="Bauernumwandlung wählen">
                <div className="chess-promo-card">
                  <strong>Umwandeln in</strong>
                  <div className="chess-promo-choices">
                    {PROMO_PIECES.map((opt) => (
                      <button
                        key={opt.type}
                        type="button"
                        className="chip chess-promo-btn"
                        onClick={() => handlePromotionPick(opt.type)}
                      >
                        <ChessPieceIcon color={pendingPromo.color} type={opt.type} size={30} />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {renderPlayerBar(bottomColor)}
        </section>

        {/* Rechte Spalte: Status, Modus, Spieler, Tisch-Notiz & Zug-Historie */}
        <aside className="stack-md">
          <section className="card card-framed tone-1" aria-label="Spielstatus und Einstellungen">
            <div className="card-titlebar">
              <h2>Partie</h2>
              <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                Zug {state.fullmoveNumber}
              </span>
            </div>
            <div className="card-body stack-sm">
              <div
                className={`chess-status-banner ${status.kind === 'checkmate' || (status.kind === 'playing' && status.inCheck) ? 'is-alert' : ''}`}
              >
                <strong>{statusText}</strong>
                {activeGame && activeGame.moves.length > 0 && (
                  <span className="mono muted" style={{ fontSize: '0.76rem' }}>
                    Letzter Zug: {formatLastMoveLabel(activeGame.lastMoveAt)}
                  </span>
                )}
              </div>

              {activeGame && (
                <>
                  <div className="field">
                    <label htmlFor="chess-mode">Spielmodus</label>
                    <select
                      id="chess-mode"
                      className="select"
                      value={activeGame.mode}
                      onChange={(e) => void handleModeChange(e.target.value as ChessMode)}
                    >
                      {(Object.keys(MODE_LABELS) as ChessMode[]).map((modeKey) => (
                        <option key={modeKey} value={modeKey}>
                          {MODE_LABELS[modeKey]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="chess-players-grid">
                    <div className="field">
                      <label htmlFor="chess-white">Weiß</label>
                      <input
                        id="chess-white"
                        className="input"
                        type="text"
                        list="chess-member-list"
                        value={activeGame.whiteName}
                        onChange={(e) => void update(activeGame.id, { whiteName: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="chess-black">Schwarz</label>
                      <input
                        id="chess-black"
                        className="input"
                        type="text"
                        list="chess-member-list"
                        disabled={activeGame.mode !== 'local'}
                        value={activeGame.blackName}
                        onChange={(e) => void update(activeGame.id, { blackName: e.target.value })}
                      />
                    </div>
                    <datalist id="chess-member-list">
                      {memberNames.map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </div>

                  <form className="chess-note-form" onSubmit={(e) => void handleSaveNote(e)}>
                    <div className="field field-grow">
                      <label htmlFor="chess-note">Tisch-Notiz</label>
                      <input
                        id="chess-note"
                        className="input"
                        type="text"
                        placeholder="z. B. Dein Zug beim nächsten Kaffee …"
                        value={noteValue}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        onBlur={() => {
                          if (activeGame && noteDraft !== null) {
                            const cleaned = noteDraft.trim();
                            setNoteDraft(null);
                            if (cleaned !== (activeGame.note ?? '')) {
                              void update(activeGame.id, { note: cleaned });
                            }
                          }
                        }}
                      />
                    </div>
                  </form>
                </>
              )}
            </div>
          </section>

          <section className="card card-framed tone-2" aria-label="Zug-Historie">
            <div className="card-titlebar">
              <h2>Zug-Historie</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!activeGame || activeGame.moves.length === 0}
                onClick={() => void handleCopyPgn()}
              >
                {copiedPgn ? 'PGN kopiert ✓' : 'PGN kopieren'}
              </button>
            </div>
            <div className="card-body">
              {movePairs.length === 0 ? (
                <div className="muted" style={{ fontSize: '0.86rem' }}>
                  Noch kein Zug gespielt – tippe auf eine weiße Figur zum Starten.
                </div>
              ) : (
                <ol className="chess-move-list mono">
                  {movePairs.map((pair) => (
                    <li key={pair.num} className="chess-move-row">
                      <span className="chess-move-num">{pair.num}.</span>
                      <span className="chess-move-san">{pair.white.san}</span>
                      <span className="chess-move-san">{pair.black?.san ?? ''}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

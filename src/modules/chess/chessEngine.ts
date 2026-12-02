import type { ChessMoveRecord, ChessPromotionPiece } from '../../core/types';

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  /** 64 Felder: 0 = a8, 7 = h8, …, 56 = a1, 63 = h1 */
  board: (ChessPiece | null)[];
  turn: ChessColor;
  castling: CastlingRights;
  enPassant: number | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

export interface LegalMove {
  from: number;
  to: number;
  piece: ChessPiece;
  captured?: ChessPiece;
  promotion?: ChessPromotionPiece;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q';
}

export type ChessGameStatus =
  | { kind: 'playing'; inCheck: boolean }
  | { kind: 'checkmate'; winner: ChessColor }
  | { kind: 'stalemate' }
  | { kind: 'insufficient' }
  | { kind: 'fifty-move' };

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function squareToCoord(sq: number): string {
  const col = sq % 8;
  const row = Math.floor(sq / 8);
  return `${FILES[col]}${8 - row}`;
}

export function coordToSquare(coord: string): number | null {
  if (coord.length !== 2) return null;
  const col = FILES.indexOf(coord[0] as (typeof FILES)[number]);
  const rank = Number(coord[1]);
  if (col < 0 || !Number.isInteger(rank) || rank < 1 || rank > 8) return null;
  return (8 - rank) * 8 + col;
}

export function oppositeColor(color: ChessColor): ChessColor {
  return color === 'w' ? 'b' : 'w';
}

export function parseFen(fen: string): ChessState {
  const parts = fen.trim().split(/\s+/);
  const rows = (parts[0] ?? '').split('/');
  const board: (ChessPiece | null)[] = Array.from({ length: 64 }, () => null);

  for (let r = 0; r < 8 && r < rows.length; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        c += Number(ch);
      } else {
        const lower = ch.toLowerCase();
        if (
          c < 8 &&
          (lower === 'p' ||
            lower === 'n' ||
            lower === 'b' ||
            lower === 'r' ||
            lower === 'q' ||
            lower === 'k')
        ) {
          board[r * 8 + c] = {
            color: ch === lower ? 'b' : 'w',
            type: lower,
          };
          c += 1;
        }
      }
    }
  }

  const turn: ChessColor = parts[1] === 'b' ? 'b' : 'w';
  const castleStr = parts[2] ?? '-';
  const castling: CastlingRights = {
    wK: castleStr.includes('K'),
    wQ: castleStr.includes('Q'),
    bK: castleStr.includes('k'),
    bQ: castleStr.includes('q'),
  };
  const epStr = parts[3] ?? '-';
  const enPassant = epStr === '-' ? null : coordToSquare(epStr);
  const halfmoveClock = Math.max(0, Number(parts[4] ?? 0) || 0);
  const fullmoveNumber = Math.max(1, Number(parts[5] ?? 1) || 1);

  return { board, turn, castling, enPassant, halfmoveClock, fullmoveNumber };
}

export function toFen(state: ChessState): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let row = '';
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const piece = state.board[r * 8 + c];
      if (!piece) {
        empty += 1;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }

  const castleStr =
    `${state.castling.wK ? 'K' : ''}${state.castling.wQ ? 'Q' : ''}${state.castling.bK ? 'k' : ''}${state.castling.bQ ? 'q' : ''}` ||
    '-';
  const epStr = state.enPassant !== null ? squareToCoord(state.enPassant) : '-';
  return `${rows.join('/')} ${state.turn} ${castleStr} ${epStr} ${state.halfmoveClock} ${state.fullmoveNumber}`;
}

export function findKingSquare(board: readonly (ChessPiece | null)[], color: ChessColor): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.color === color && p.type === 'k') return i;
  }
  return -1;
}

const KNIGHT_OFFSETS = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
] as const;

const KING_OFFSETS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
] as const;

const BISHOP_DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
] as const;

const ROOK_DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

/** Prüft, ob Feld `sq` von irgendeiner Figur der Farbe `byColor` angegriffen wird */
export function isSquareAttacked(
  board: readonly (ChessPiece | null)[],
  sq: number,
  byColor: ChessColor,
): boolean {
  const row = Math.floor(sq / 8);
  const col = sq % 8;

  // Bauern-Angriffe
  const pawnRow = byColor === 'w' ? row + 1 : row - 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    for (const dc of [-1, 1]) {
      const pc = col + dc;
      if (pc >= 0 && pc < 8) {
        const p = board[pawnRow * 8 + pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
  }

  // Springer
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // König
  for (const [dr, dc] of KING_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p && p.color === byColor && p.type === 'k') return true;
    }
  }

  // Läufer / Dame (diagonal)
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Turm / Dame (orthogonal)
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(board: readonly (ChessPiece | null)[], color: ChessColor): boolean {
  const kingSq = findKingSquare(board, color);
  if (kingSq < 0) return false;
  return isSquareAttacked(board, kingSq, oppositeColor(color));
}

function generatePseudoMoves(state: ChessState): LegalMove[] {
  const moves: LegalMove[] = [];
  const { board, turn, castling, enPassant } = state;
  const enemy = oppositeColor(turn);

  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece.color !== turn) continue;

    const row = Math.floor(from / 8);
    const col = from % 8;

    if (piece.type === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;
      const nextRow = row + dir;

      if (nextRow >= 0 && nextRow < 8) {
        const oneStep = nextRow * 8 + col;
        if (!board[oneStep]) {
          if (nextRow === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n'] as const) {
              moves.push({ from, to: oneStep, piece, promotion: promo });
            }
          } else {
            moves.push({ from, to: oneStep, piece });
            // Doppelschritt aus der Grundstellung
            if (row === startRow) {
              const twoStep = (row + dir * 2) * 8 + col;
              if (!board[twoStep]) {
                moves.push({ from, to: twoStep, piece });
              }
            }
          }
        }

        // Schlagen diagonal & En Passant
        for (const dc of [-1, 1]) {
          const nc = col + dc;
          if (nc < 0 || nc >= 8) continue;
          const targetSq = nextRow * 8 + nc;
          const targetPiece = board[targetSq];
          if (targetPiece && targetPiece.color === enemy) {
            if (nextRow === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n'] as const) {
                moves.push({
                  from,
                  to: targetSq,
                  piece,
                  captured: targetPiece,
                  promotion: promo,
                });
              }
            } else {
              moves.push({ from, to: targetSq, piece, captured: targetPiece });
            }
          } else if (enPassant !== null && targetSq === enPassant) {
            const epPawn = board[row * 8 + nc];
            if (epPawn && epPawn.color === enemy && epPawn.type === 'p') {
              moves.push({
                from,
                to: targetSq,
                piece,
                captured: epPawn,
                isEnPassant: true,
              });
            }
          }
        }
      }
    } else if (piece.type === 'n') {
      for (const [dr, dc] of KNIGHT_OFFSETS) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
        const to = r * 8 + c;
        const target = board[to];
        if (!target || target.color === enemy) {
          moves.push({ from, to, piece, captured: target ?? undefined });
        }
      }
    } else if (piece.type === 'k') {
      for (const [dr, dc] of KING_OFFSETS) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= 8 || c < 0 || c >= 8) continue;
        const to = r * 8 + c;
        const target = board[to];
        if (!target || target.color === enemy) {
          moves.push({ from, to, piece, captured: target ?? undefined });
        }
      }

      // Rochade
      const homeSq = turn === 'w' ? 60 : 4;
      if (from === homeSq && !isSquareAttacked(board, homeSq, enemy)) {
        const canShort = turn === 'w' ? castling.wK : castling.bK;
        const canLong = turn === 'w' ? castling.wQ : castling.bQ;
        const shortRookSq = turn === 'w' ? 63 : 7;
        const longRookSq = turn === 'w' ? 56 : 0;

        if (
          canShort &&
          board[shortRookSq]?.type === 'r' &&
          board[shortRookSq]?.color === turn &&
          !board[homeSq + 1] &&
          !board[homeSq + 2] &&
          !isSquareAttacked(board, homeSq + 1, enemy) &&
          !isSquareAttacked(board, homeSq + 2, enemy)
        ) {
          moves.push({ from, to: homeSq + 2, piece, isCastle: 'K' });
        }

        if (
          canLong &&
          board[longRookSq]?.type === 'r' &&
          board[longRookSq]?.color === turn &&
          !board[homeSq - 1] &&
          !board[homeSq - 2] &&
          !board[homeSq - 3] &&
          !isSquareAttacked(board, homeSq - 1, enemy) &&
          !isSquareAttacked(board, homeSq - 2, enemy)
        ) {
          moves.push({ from, to: homeSq - 2, piece, isCastle: 'Q' });
        }
      }
    } else {
      const dirs =
        piece.type === 'b'
          ? BISHOP_DIRS
          : piece.type === 'r'
            ? ROOK_DIRS
            : [...BISHOP_DIRS, ...ROOK_DIRS];
      for (const [dr, dc] of dirs) {
        let r = row + dr;
        let c = col + dc;
        while (r >= 0 && r < 8 && c >= 0 && c < 8) {
          const to = r * 8 + c;
          const target = board[to];
          if (!target) {
            moves.push({ from, to, piece });
          } else {
            if (target.color === enemy) {
              moves.push({ from, to, piece, captured: target });
            }
            break;
          }
          r += dr;
          c += dc;
        }
      }
    }
  }

  return moves;
}

/** Wendet einen Zug unveränderlich auf den Spielzustand an */
export function applyMove(state: ChessState, move: LegalMove): ChessState {
  const board = state.board.slice();
  const movedPiece: ChessPiece = move.promotion
    ? { color: move.piece.color, type: move.promotion }
    : move.piece;

  board[move.from] = null;
  board[move.to] = movedPiece;

  if (move.isEnPassant) {
    const epCapturedSq = Math.floor(move.from / 8) * 8 + (move.to % 8);
    board[epCapturedSq] = null;
  }

  if (move.isCastle === 'K') {
    const rookFrom = move.piece.color === 'w' ? 63 : 7;
    const rookTo = move.piece.color === 'w' ? 61 : 5;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  } else if (move.isCastle === 'Q') {
    const rookFrom = move.piece.color === 'w' ? 56 : 0;
    const rookTo = move.piece.color === 'w' ? 59 : 3;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }

  const castling: CastlingRights = { ...state.castling };
  if (move.piece.type === 'k') {
    if (move.piece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (move.from === 63 || move.to === 63) castling.wK = false;
  if (move.from === 56 || move.to === 56) castling.wQ = false;
  if (move.from === 7 || move.to === 7) castling.bK = false;
  if (move.from === 0 || move.to === 0) castling.bQ = false;

  const enPassant =
    move.piece.type === 'p' && Math.abs(move.to - move.from) === 16
      ? (move.from + move.to) / 2
      : null;

  const halfmoveClock =
    move.piece.type === 'p' || move.captured ? 0 : state.halfmoveClock + 1;
  const fullmoveNumber = state.turn === 'b' ? state.fullmoveNumber + 1 : state.fullmoveNumber;

  return {
    board,
    turn: oppositeColor(state.turn),
    castling,
    enPassant,
    halfmoveClock,
    fullmoveNumber,
  };
}

/** Liefert alle streng legalen Züge (eigener König darf nach dem Zug nicht im Schach stehen) */
export function getLegalMoves(state: ChessState): LegalMove[] {
  const pseudo = generatePseudoMoves(state);
  const legal: LegalMove[] = [];
  for (const move of pseudo) {
    const next = applyMove(state, move);
    if (!isKingInCheck(next.board, state.turn)) {
      legal.push(move);
    }
  }
  return legal;
}

function hasInsufficientMaterial(board: readonly (ChessPiece | null)[]): boolean {
  const pieces: { color: ChessColor; type: ChessPieceType; sq: number }[] = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.type !== 'k') pieces.push({ ...p, sq: i });
  }
  if (pieces.length === 0) return true; // K vs K
  if (pieces.length === 1 && (pieces[0].type === 'b' || pieces[0].type === 'n')) return true;
  if (
    pieces.length === 2 &&
    pieces[0].type === 'b' &&
    pieces[1].type === 'b' &&
    pieces[0].color !== pieces[1].color
  ) {
    const c0 = (Math.floor(pieces[0].sq / 8) + (pieces[0].sq % 8)) % 2;
    const c1 = (Math.floor(pieces[1].sq / 8) + (pieces[1].sq % 8)) % 2;
    if (c0 === c1) return true;
  }
  return false;
}

export function getGameStatus(state: ChessState): ChessGameStatus {
  const legal = getLegalMoves(state);
  const inCheck = isKingInCheck(state.board, state.turn);

  if (legal.length === 0) {
    return inCheck ? { kind: 'checkmate', winner: oppositeColor(state.turn) } : { kind: 'stalemate' };
  }
  if (hasInsufficientMaterial(state.board)) {
    return { kind: 'insufficient' };
  }
  if (state.halfmoveClock >= 100) {
    return { kind: 'fifty-move' };
  }
  return { kind: 'playing', inCheck };
}

/** Erzeugt Standard-Algebraische Notation (SAN) inkl. Eindeutigkeit, Schach (+) & Matt (#) */
export function formatMoveSan(
  state: ChessState,
  move: LegalMove,
  allLegalMoves: readonly LegalMove[],
): string {
  const next = applyMove(state, move);
  const nextStatus = getGameStatus(next);
  const suffix =
    nextStatus.kind === 'checkmate'
      ? '#'
      : nextStatus.kind === 'playing' && nextStatus.inCheck
        ? '+'
        : '';

  if (move.isCastle === 'K') return `O-O${suffix}`;
  if (move.isCastle === 'Q') return `O-O-O${suffix}`;

  const dest = squareToCoord(move.to);
  const captureMark = move.captured ? 'x' : '';
  const promoMark = move.promotion ? `=${move.promotion.toUpperCase()}` : '';

  if (move.piece.type === 'p') {
    const fromFile = move.captured ? FILES[move.from % 8] : '';
    return `${fromFile}${captureMark}${dest}${promoMark}${suffix}`;
  }

  const pieceLetter = move.piece.type.toUpperCase();
  const ambiguous = allLegalMoves.filter(
    (m) =>
      m.from !== move.from &&
      m.to === move.to &&
      m.piece.type === move.piece.type &&
      m.piece.color === move.piece.color,
  );
  let disambig = '';
  if (ambiguous.length > 0) {
    const sameFile = ambiguous.some((m) => m.from % 8 === move.from % 8);
    const sameRank = ambiguous.some((m) => Math.floor(m.from / 8) === Math.floor(move.from / 8));
    if (!sameFile) disambig = FILES[move.from % 8];
    else if (!sameRank) disambig = String(8 - Math.floor(move.from / 8));
    else disambig = squareToCoord(move.from);
  }

  return `${pieceLetter}${disambig}${captureMark}${dest}${suffix}`;
}

/** Spielt eine gespeicherte Zugliste ab Grundstellung nach (für Rückgängig & Validierung) */
export function replayMoves(moves: readonly Pick<ChessMoveRecord, 'from' | 'to' | 'promotion'>[]): ChessState {
  let state = parseFen(INITIAL_FEN);
  for (const rec of moves) {
    const legal = getLegalMoves(state);
    const found = legal.find(
      (m) =>
        m.from === rec.from &&
        m.to === rec.to &&
        (m.promotion ?? undefined) === (rec.promotion ?? undefined),
    );
    if (!found) break;
    state = applyMove(state, found);
  }
  return state;
}

/** Formatiert die Zugliste als klassisches PGN */
export function formatPgn(
  moves: readonly ChessMoveRecord[],
  whiteName: string,
  blackName: string,
): string {
  const header = `[Event "Haushaltsplaner Dauer-Brett"]\n[White "${whiteName}"]\n[Black "${blackName}"]`;
  const pairs: string[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    const num = Math.floor(i / 2) + 1;
    const w = moves[i]?.san ?? '';
    const b = moves[i + 1]?.san;
    pairs.push(b ? `${num}. ${w} ${b}` : `${num}. ${w}`);
  }
  return `${header}\n\n${pairs.join(' ')}`.trim();
}

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const START_COUNTS: Record<Exclude<ChessPieceType, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

export interface CapturedSummary {
  /** Von Weiß geschlagene schwarze Figuren */
  byWhite: ChessPieceType[];
  /** Von Schwarz geschlagene weiße Figuren */
  byBlack: ChessPieceType[];
  /** Materialvorteil aus Sicht von Weiß (>0 = Weiß vorn, <0 = Schwarz vorn) */
  materialDiff: number;
}

export function computeCapturedSummary(board: readonly (ChessPiece | null)[]): CapturedSummary {
  const present: Record<ChessColor, Record<ChessPieceType, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };
  let wMat = 0;
  let bMat = 0;

  for (const p of board) {
    if (!p) continue;
    present[p.color][p.type] += 1;
    if (p.color === 'w') wMat += PIECE_VALUES[p.type];
    else bMat += PIECE_VALUES[p.type];
  }

  const order: Exclude<ChessPieceType, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];
  const byWhite: ChessPieceType[] = [];
  const byBlack: ChessPieceType[] = [];

  for (const type of order) {
    const missingBlack = Math.max(0, START_COUNTS[type] - present.b[type]);
    for (let i = 0; i < missingBlack; i++) byWhite.push(type);
    const missingWhite = Math.max(0, START_COUNTS[type] - present.w[type]);
    for (let i = 0; i < missingWhite; i++) byBlack.push(type);
  }

  return { byWhite, byBlack, materialDiff: wMat - bMat };
}

// ==========================================================================
// Kompakte Offline-KI (Alpha-Beta mit Zentrums- & Entwicklungs-Heuristik)
// ==========================================================================

const EVAL_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const CENTER_BONUS = [
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 4, 4, 6, 6, 4, 4, 0,
  0, 4, 12, 16, 16, 12, 4, 0,
  0, 6, 16, 24, 24, 16, 6, 0,
  0, 6, 16, 24, 24, 16, 6, 0,
  0, 4, 12, 16, 16, 12, 4, 0,
  0, 4, 4, 6, 6, 4, 4, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
] as const;

function evaluateBoard(state: ChessState): number {
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p) continue;
    const row = Math.floor(sq / 8);
    let val = EVAL_VALUES[p.type];
    if (p.type === 'p') {
      const advance = p.color === 'w' ? 6 - row : row - 1;
      val += advance * 8 + (CENTER_BONUS[sq] >> 1);
    } else if (p.type === 'n' || p.type === 'b') {
      val += CENTER_BONUS[sq];
    } else if (p.type === 'q') {
      val += CENTER_BONUS[sq] >> 2;
    }
    score += p.color === 'w' ? val : -val;
  }
  return score;
}

function scoreMoveOrder(move: LegalMove): number {
  let score = 0;
  if (move.captured) {
    score += EVAL_VALUES[move.captured.type] * 10 - EVAL_VALUES[move.piece.type];
  }
  if (move.promotion) score += EVAL_VALUES[move.promotion] * 8;
  if (move.isCastle) score += 60;
  score += CENTER_BONUS[move.to];
  return score;
}

function alphaBeta(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  const legal = getLegalMoves(state);
  if (legal.length === 0) {
    if (isKingInCheck(state.board, state.turn)) {
      // Matt-Bewertung bevorzugt schnelleres Matt
      return maximizing ? -90000 - depth * 100 : 90000 + depth * 100;
    }
    return 0; // Patt
  }
  if (depth === 0) {
    return evaluateBoard(state);
  }

  legal.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  if (maximizing) {
    let best = -Infinity;
    for (const move of legal) {
      const val = alphaBeta(applyMove(state, move), depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of legal) {
    const val = alphaBeta(applyMove(state, move), depth - 1, alpha, beta, true);
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

/** Wählt einen starken, schnellen Offline-Zug für die KI (Leicht = Tiefe 2, Mittel = Tiefe 3) */
export function chooseAiMove(
  state: ChessState,
  difficulty: 'easy' | 'medium',
): LegalMove | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;

  legal.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
  const maximizing = state.turn === 'w';
  const depth = difficulty === 'medium' ? 2 : 1;

  const scored = legal.map((move) => ({
    move,
    score: alphaBeta(applyMove(state, move), depth, -Infinity, Infinity, !maximizing),
  }));

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
  const bestScore = scored[0].score;

  // Bei „Leicht“ leichte menschliche Varianz innerhalb von 45 Centipawns
  const margin = difficulty === 'easy' ? 45 : 8;
  const pool = scored.filter((item) => Math.abs(item.score - bestScore) <= margin);
  return pool[Math.floor(Math.random() * pool.length)]?.move ?? scored[0].move;
}

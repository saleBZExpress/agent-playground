// Chess rules engine. No DOM. Works in browsers (window.ChessEngine) and Node (module.exports).
// Board: array of 64, index = rank*8 + file, index 0 = a8, 63 = h1.
// Pieces: uppercase = white, lowercase = black, '' = empty.
(function (root) {
  'use strict';

  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function colorOf(p) { return p === '' ? null : (p === p.toUpperCase() ? 'w' : 'b'); }
  function sq(name) { return (8 - parseInt(name[1], 10)) * 8 + (name.charCodeAt(0) - 97); }
  function name(i) { return String.fromCharCode(97 + (i % 8)) + (8 - Math.floor(i / 8)); }

  function fromFEN(fen) {
    var parts = fen.split(' ');
    var board = [];
    parts[0].split('/').forEach(function (row) {
      for (var i = 0; i < row.length; i++) {
        var c = row[i];
        if (/\d/.test(c)) { for (var n = 0; n < +c; n++) board.push(''); } else board.push(c);
      }
    });
    var cs = parts[2] || '-';
    return {
      board: board,
      turn: parts[1] || 'w',
      castling: { K: cs.indexOf('K') >= 0, Q: cs.indexOf('Q') >= 0, k: cs.indexOf('k') >= 0, q: cs.indexOf('q') >= 0 },
      ep: parts[3] && parts[3] !== '-' ? sq(parts[3]) : null
    };
  }

  function newGame() { return fromFEN(START_FEN); }

  // Is square s attacked by any piece of color `by`?
  function isAttacked(board, s, by) {
    var r = Math.floor(s / 8), f = s % 8, i, d, rr, ff, p;
    var pawn = by === 'w' ? 'P' : 'p';
    var pr = by === 'w' ? r + 1 : r - 1; // pawns of `by` sit one rank behind the target
    for (i = -1; i <= 1; i += 2) {
      ff = f + i;
      if (pr >= 0 && pr < 8 && ff >= 0 && ff < 8 && board[pr * 8 + ff] === pawn) return true;
    }
    var n = by === 'w' ? 'N' : 'n', k = by === 'w' ? 'K' : 'k';
    for (i = 0; i < 8; i++) {
      rr = r + KNIGHT[i][0]; ff = f + KNIGHT[i][1];
      if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && board[rr * 8 + ff] === n) return true;
      rr = r + KING[i][0]; ff = f + KING[i][1];
      if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && board[rr * 8 + ff] === k) return true;
    }
    var q = by === 'w' ? 'Q' : 'q', b = by === 'w' ? 'B' : 'b', ro = by === 'w' ? 'R' : 'r';
    for (d = 0; d < 8; d++) {
      var dir = d < 4 ? DIAG[d] : ORTH[d - 4];
      var slider = d < 4 ? b : ro;
      rr = r + dir[0]; ff = f + dir[1];
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
        p = board[rr * 8 + ff];
        if (p !== '') { if (p === q || p === slider) return true; break; }
        rr += dir[0]; ff += dir[1];
      }
    }
    return false;
  }

  function findKing(board, color) { return board.indexOf(color === 'w' ? 'K' : 'k'); }
  function inCheck(state, color) {
    color = color || state.turn;
    var k = findKing(state.board, color);
    return k >= 0 && isAttacked(state.board, k, color === 'w' ? 'b' : 'w');
  }

  function pseudoMoves(state) {
    var board = state.board, us = state.turn, them = us === 'w' ? 'b' : 'w', moves = [];
    function add(from, to, extra) {
      var m = { from: from, to: to, piece: board[from], captured: board[to] };
      if (extra) for (var k in extra) m[k] = extra[k];
      moves.push(m);
    }
    for (var s = 0; s < 64; s++) {
      var p = board[s];
      if (p === '' || colorOf(p) !== us) continue;
      var t = p.toLowerCase(), r = Math.floor(s / 8), f = s % 8, i, rr, ff, to;
      if (t === 'p') {
        var dr = us === 'w' ? -1 : 1, startR = us === 'w' ? 6 : 1, lastR = us === 'w' ? 0 : 7;
        var pushPawn = function (from, to2, extra) {
          if (Math.floor(to2 / 8) === lastR) {
            ['q', 'r', 'b', 'n'].forEach(function (pc) {
              var e = { promotion: us === 'w' ? pc.toUpperCase() : pc };
              if (extra) for (var k in extra) e[k] = extra[k];
              add(from, to2, e);
            });
          } else add(from, to2, extra);
        };
        rr = r + dr;
        if (rr >= 0 && rr < 8 && board[rr * 8 + f] === '') {
          pushPawn(s, rr * 8 + f);
          if (r === startR && board[(r + 2 * dr) * 8 + f] === '') add(s, (r + 2 * dr) * 8 + f, { double: true });
        }
        for (i = -1; i <= 1; i += 2) {
          ff = f + i;
          if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
          to = rr * 8 + ff;
          if (board[to] !== '' && colorOf(board[to]) === them) pushPawn(s, to);
          else if (to === state.ep && board[to] === '') add(s, to, { enPassant: true, captured: board[r * 8 + ff] });
        }
      } else if (t === 'n' || t === 'k') {
        var deltas = t === 'n' ? KNIGHT : KING;
        for (i = 0; i < 8; i++) {
          rr = r + deltas[i][0]; ff = f + deltas[i][1];
          if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
          to = rr * 8 + ff;
          if (colorOf(board[to]) !== us) add(s, to);
        }
        if (t === 'k') {
          var home = us === 'w' ? 60 : 4, K = us === 'w' ? 'K' : 'k', Q = us === 'w' ? 'Q' : 'q';
          if (s === home && !isAttacked(board, home, them)) {
            if (state.castling[K] && board[home + 1] === '' && board[home + 2] === '' &&
                board[home + 3] === (us === 'w' ? 'R' : 'r') &&
                !isAttacked(board, home + 1, them) && !isAttacked(board, home + 2, them)) {
              add(s, home + 2, { castle: 'K' });
            }
            if (state.castling[Q] && board[home - 1] === '' && board[home - 2] === '' && board[home - 3] === '' &&
                board[home - 4] === (us === 'w' ? 'R' : 'r') &&
                !isAttacked(board, home - 1, them) && !isAttacked(board, home - 2, them)) {
              add(s, home - 2, { castle: 'Q' });
            }
          }
        }
      } else {
        var dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : DIAG.concat(ORTH);
        for (i = 0; i < dirs.length; i++) {
          rr = r + dirs[i][0]; ff = f + dirs[i][1];
          while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
            to = rr * 8 + ff;
            if (board[to] === '') add(s, to);
            else { if (colorOf(board[to]) !== us) add(s, to); break; }
            rr += dirs[i][0]; ff += dirs[i][1];
          }
        }
      }
    }
    return moves;
  }

  // Apply a move (assumed pseudo-legal) and return the new state.
  function applyMove(state, m) {
    var board = state.board.slice();
    board[m.to] = m.promotion || m.piece;
    board[m.from] = '';
    if (m.enPassant) board[m.to + (state.turn === 'w' ? 8 : -8)] = '';
    if (m.castle) {
      var home = m.from;
      if (m.castle === 'K') { board[home + 1] = board[home + 3]; board[home + 3] = ''; }
      else { board[home - 1] = board[home - 4]; board[home - 4] = ''; }
    }
    var castling = { K: state.castling.K, Q: state.castling.Q, k: state.castling.k, q: state.castling.q };
    [m.from, m.to].forEach(function (x) {
      if (x === 60) { castling.K = false; castling.Q = false; }
      if (x === 63) castling.K = false;
      if (x === 56) castling.Q = false;
      if (x === 4) { castling.k = false; castling.q = false; }
      if (x === 7) castling.k = false;
      if (x === 0) castling.q = false;
    });
    return {
      board: board,
      turn: state.turn === 'w' ? 'b' : 'w',
      castling: castling,
      ep: m.double ? (m.from + m.to) / 2 : null
    };
  }

  function legalMoves(state) {
    var us = state.turn;
    return pseudoMoves(state).filter(function (m) {
      var next = applyMove(state, m);
      return !inCheck(next, us);
    });
  }

  // Returns the new state, or null if the move is not legal.
  // `move` needs from, to and (for promotion) promotion as a piece letter or lowercase type; defaults to queen.
  function makeMove(state, move) {
    var wanted = move.promotion ? (state.turn === 'w' ? move.promotion.toUpperCase() : move.promotion.toLowerCase()) : null;
    var cands = legalMoves(state).filter(function (m) { return m.from === move.from && m.to === move.to; });
    if (!cands.length) return null;
    var m = cands.filter(function (c) { return c.promotion === wanted; })[0] ||
            (wanted ? null : cands.filter(function (c) { return !c.promotion || c.promotion.toLowerCase() === 'q'; })[0]);
    return m ? applyMove(state, m) : null;
  }

  // 'checkmate' | 'stalemate' | 'check' | 'ongoing'
  function status(state) {
    var chk = inCheck(state), any = legalMoves(state).length > 0;
    if (!any) return chk ? 'checkmate' : 'stalemate';
    return chk ? 'check' : 'ongoing';
  }

  var api = {
    START_FEN: START_FEN, fromFEN: fromFEN, newGame: newGame, legalMoves: legalMoves, makeMove: makeMove,
    inCheck: inCheck, status: status, sq: sq, name: name, colorOf: colorOf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChessEngine = api;
})(typeof window !== 'undefined' ? window : this);

(function () {
  'use strict';
  var E = window.ChessEngine;
  var GLYPH = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
                k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  var boardEl = document.getElementById('board');
  var turnEl = document.getElementById('turn');
  var statusEl = document.getElementById('status');
  var promoEl = document.getElementById('promo');
  var state, selected, targets, last, pendingPromo;

  function reset() {
    state = E.newGame(); selected = null; targets = []; last = null; pendingPromo = null;
    render();
  }

  function render() {
    var st = E.status(state), who = state.turn === 'w' ? 'White' : 'Black';
    var over = st === 'checkmate' || st === 'stalemate';
    turnEl.textContent = over ? 'Game over' : who + ' to move';
    statusEl.textContent = st === 'check' ? who + ' is in check!' :
      st === 'checkmate' ? 'Checkmate! ' + (state.turn === 'w' ? 'Black' : 'White') + ' wins.' :
      st === 'stalemate' ? 'Stalemate - draw.' : '';
    var kingSq = st === 'check' || st === 'checkmate' ? state.board.indexOf(state.turn === 'w' ? 'K' : 'k') : -1;
    boardEl.innerHTML = '';
    for (var i = 0; i < 64; i++) {
      var d = document.createElement('div'), p = state.board[i];
      var cls = 'sq ' + (((i >> 3) + (i & 7)) % 2 ? 'dark' : 'light');
      if (i === selected) cls += ' selected';
      if (last && (i === last.from || i === last.to)) cls += ' last';
      if (i === kingSq) cls += ' checked';
      if (targets.indexOf(i) >= 0) cls += ' target' + (p !== '' ? ' capture' : '');
      d.className = cls;
      d.dataset.sq = i;
      d.setAttribute('role', 'gridcell');
      d.setAttribute('aria-label', E.name(i) + (p ? ' ' + p : ''));
      if (p) {
        var s = document.createElement('span');
        s.className = 'piece ' + E.colorOf(p);
        s.textContent = GLYPH[p];
        d.appendChild(s);
      }
      d.addEventListener('click', onClick.bind(null, i));
      boardEl.appendChild(d);
    }
  }

  function finish(from, to, promotion) {
    var next = E.makeMove(state, { from: from, to: to, promotion: promotion });
    if (!next) return;
    state = next; last = { from: from, to: to }; selected = null; targets = []; pendingPromo = null;
    promoEl.hidden = true;
    render();
  }

  function onClick(i) {
    if (pendingPromo) return;
    var st = E.status(state);
    if (st === 'checkmate' || st === 'stalemate') return;
    if (selected !== null && targets.indexOf(i) >= 0) {
      var mover = state.board[selected];
      if (mover.toLowerCase() === 'p' && (i < 8 || i > 55)) return askPromotion(selected, i);
      return finish(selected, i);
    }
    var p = state.board[i];
    if (p !== '' && E.colorOf(p) === state.turn && i !== selected) {
      selected = i;
      targets = E.legalMoves(state).filter(function (m) { return m.from === i; }).map(function (m) { return m.to; });
    } else { selected = null; targets = []; }
    render();
  }

  function askPromotion(from, to) {
    pendingPromo = { from: from, to: to };
    promoEl.innerHTML = 'Promote to: ';
    ['Q', 'R', 'B', 'N'].forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = GLYPH[state.turn === 'w' ? t : t.toLowerCase()];
      b.setAttribute('aria-label', t);
      b.addEventListener('click', function () { finish(from, to, t); });
      promoEl.appendChild(b);
    });
    promoEl.hidden = false;
  }

  document.getElementById('new').addEventListener('click', function () { promoEl.hidden = true; reset(); });
  reset();
})();

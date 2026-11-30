'use strict';
var assert = require('assert');
var E = require('./engine.js');
var passed = 0;
function test(n, fn) { fn(); passed++; console.log('ok - ' + n); }
function play(state, moves) {
  moves.forEach(function (mv) {
    var s = E.makeMove(state, { from: E.sq(mv.slice(0, 2)), to: E.sq(mv.slice(2, 4)), promotion: mv[4] });
    assert(s, 'illegal move ' + mv);
    state = s;
  });
  return state;
}
function targets(state, from) {
  return E.legalMoves(state).filter(function (m) { return m.from === E.sq(from); }).map(function (m) { return E.name(m.to); }).sort();
}

test('initial position has 20 legal moves', function () {
  assert.strictEqual(E.legalMoves(E.newGame()).length, 20);
});
test('check is detected', function () {
  var s = play(E.newGame(), ['e2e4', 'f7f6', 'd1h5', 'g7g6', 'h5g6']);
  assert.strictEqual(E.status(s), 'check');
  assert(E.legalMoves(s).length > 0);
});
test("fool's mate is checkmate", function () {
  var s = play(E.newGame(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.strictEqual(E.status(s), 'checkmate');
  assert.strictEqual(E.legalMoves(s).length, 0);
});
test('stalemate position', function () {
  var s = E.fromFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.strictEqual(E.status(s), 'stalemate');
});
test('castling both sides, and rights/attack restrictions', function () {
  var s = E.fromFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert(targets(s, 'e1').indexOf('g1') >= 0 && targets(s, 'e1').indexOf('c1') >= 0);
  var k = E.makeMove(s, { from: E.sq('e1'), to: E.sq('g1') });
  assert.strictEqual(k.board[E.sq('g1')], 'K');
  assert.strictEqual(k.board[E.sq('f1')], 'R');
  assert.strictEqual(k.board[E.sq('h1')], '');
  var q = E.makeMove(E.fromFEN('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1'), { from: E.sq('e8'), to: E.sq('c8') });
  assert.strictEqual(q.board[E.sq('c8')], 'k');
  assert.strictEqual(q.board[E.sq('d8')], 'r');
  // cannot castle through an attacked square (rook on f8 hits f1)
  var t = E.fromFEN('5r1k/8/8/8/8/8/8/4K2R w K - 0 1');
  assert.strictEqual(targets(t, 'e1').indexOf('g1'), -1);
  // cannot castle out of check
  var c = E.fromFEN('4r2k/8/8/8/8/8/8/4K2R w K - 0 1');
  assert.strictEqual(targets(c, 'e1').indexOf('g1'), -1);
  // rights lost after king moves
  var m = play(E.fromFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), ['e1e2', 'a8a7', 'e2e1', 'a7a8']);
  assert.strictEqual(targets(m, 'e1').indexOf('g1'), -1);
});
test('en passant capture', function () {
  var s = play(E.newGame(), ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  assert(targets(s, 'e5').indexOf('d6') >= 0);
  s = play(s, ['e5d6']);
  assert.strictEqual(s.board[E.sq('d5')], '');
  assert.strictEqual(s.board[E.sq('d6')], 'P');
  // en passant only available immediately
  var t = play(E.newGame(), ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'h7h6']);
  assert.strictEqual(targets(t, 'e5').indexOf('d6'), -1);
});
test('promotion (default queen, and underpromotion)', function () {
  var s = E.fromFEN('7k/P7/8/8/8/8/8/K7 w - - 0 1');
  assert.strictEqual(E.legalMoves(s).filter(function (m) { return m.from === E.sq('a7'); }).length, 4);
  assert.strictEqual(E.makeMove(s, { from: E.sq('a7'), to: E.sq('a8') }).board[0], 'Q');
  assert.strictEqual(E.makeMove(s, { from: E.sq('a7'), to: E.sq('a8'), promotion: 'n' }).board[0], 'N');
});
test('pinned pieces cannot move illegally', function () {
  var s = E.fromFEN('4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1');
  assert.deepStrictEqual(targets(s, 'e2'), ['e3', 'e4', 'e5', 'e6', 'e7', 'e8']);
  var n = E.fromFEN('4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1');
  assert.deepStrictEqual(targets(n, 'e2'), []);
  assert.strictEqual(E.makeMove(n, { from: E.sq('e2'), to: E.sq('c3') }), null);
});
test('king cannot move into check', function () {
  var s = E.fromFEN('7k/8/8/8/8/8/r7/4K3 w - - 0 1');
  assert.deepStrictEqual(targets(s, 'e1'), ['d1', 'e2', 'f1', 'f2'].filter(function (x) { return x[1] !== '2'; }));
});
console.log(passed + ' tests passed');

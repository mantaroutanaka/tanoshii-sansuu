const assert = require('node:assert/strict');
const { STAGES, TILE_VALUES, evaluateRun, generateQuestions, recommendedStageId, makeChoices, tileEquation } =
  require('../js/tile-flash.js');

let seed = 417;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
let checked = 0;
for (const stage of STAGES) {
  for (let i = 0; i < 1000; i++) {
    const questions = generateQuestions(stage.id, rand);
    assert.equal(questions.length, 10);
    for (const { answer, choices } of questions) {
      assert.equal(choices.length, 4);
      assert.equal(new Set(choices).size, 4);
      assert.equal(choices.filter(n => n === answer).length, 1);
      if (stage === STAGES[0]) {
        assert.ok(choices.every(n => TILE_VALUES.includes(n)));
      } else {
        assert.ok(choices.every(n => n > 0 && String(n).length === String(answer).length));
        if (stage === STAGES[1] && answer >= 10) assert.ok(choices.every(n => n % 10 === 0));
      }
      assert.equal(tileEquation(answer).split(' ＋ ').map(Number).reduce((a, b) => a + b), answer);
      checked++;
    }
    if (stage === STAGES[1]) assert.equal(questions.filter(q => q.answer < 10).length, 5);
    if (stage === STAGES[3]) {
      assert.equal(questions.filter(q => Math.floor(q.answer / 10) % 10 === 0).length, 3);
      assert.equal(questions.filter(q => q.answer % 10 === 0).length, 2);
    }
  }
}
assert.deepEqual(makeChoices('tile_flash_3', 78, rand).sort((a,b) => a - b), [28, 73, 78, 87]);
assert.equal(tileEquation(78), '50 ＋ 20 ＋ 5 ＋ 3');
assert.equal(tileEquation(203), '200 ＋ 3');
assert.deepEqual(evaluateRun(undefined, 9000, 9, 10, 20),
  { isNewBest: false, bestMs: undefined, targetCleared: false });
assert.deepEqual(evaluateRun(19000, 9000, 9, 10, 20),
  { isNewBest: false, bestMs: 19000, targetCleared: false });
assert.deepEqual(evaluateRun(19000, 18000, 10, 10, 20),
  { isNewBest: true, bestMs: 18000, targetCleared: true });
assert.deepEqual(evaluateRun(undefined, 21000, 10, 10, 20),
  { isNewBest: true, bestMs: 21000, targetCleared: false });
assert.equal(evaluateRun(undefined, 20000, 10, 10, 20).targetCleared, true);
assert.equal(recommendedStageId({ tile_flash_1: 20001 }), 'tile_flash_1');
assert.equal(recommendedStageId({ tile_flash_1: 20000 }), 'tile_flash_2');
console.log(checked + ' questions checked; record eligibility tests passed.');

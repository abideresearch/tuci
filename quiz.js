const quizEngine = (() => {
  const labels = ["看英文选中文", "看图补句", "听音选词", "看图拼写", "补全单词"];
  function shuffle(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function question(word, kind, position) {
    const answer = kind === 0 ? word.zh : kind === 4 ? word.id.slice(word.prefix.length) : word.id;
    const options = shuffle([word.meanings, word.distractors, word.sounds][kind] || []);
    if (kind < 3) options.splice(position, 0, answer);
    return {word, kind, answer, options, label: labels[kind], heard: false, result: null};
  }
  function create(deck, current) {
    // Cycle independently of the previous and next cards. Practise the selected suffix last.
    const others = shuffle(deck.filter(w => w !== current));
    const order = [others[0] || current, current, others[1] || current, others[0] || current, current];
    const slots = shuffle([0, 1, 2, 3]);
    return order.map((w,k) => question(w, k, slots[k]));
  }
  function retry(missed) {
    return missed.map(({word,kind}) => question(word,kind,Math.floor(Math.random()*4)));
  }
  function submit(q, input) {
    const value = input.trim().toLowerCase();
    if (!value || q.result || (q.kind === 2 && !q.heard)) return false;
    const correct = value === q.answer;
    const feedback = q.kind === 4 ? q.answer + "（完整词 " + q.word.id + "）" : q.answer;
    q.result = {value, correct, message: correct ? "答对了" : "是 " + feedback};
    return true;
  }
  return {create, retry, submit, labels};
})();
if (typeof module !== "undefined") module.exports = quizEngine;

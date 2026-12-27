// Persisted kinds 0–5 retain their original meaning. Kind 6 is written translation.
const quizEngine = (() => {
  const labels = ["英文辨义","语境填词","听音写词","回忆拼写","补全单词","词根辨义","默写词义"];
  function shuffle(values) {
    const copy=[...values];
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function question(word,kind,variant=0) {
    const answer=[word.zh,word.id,word.id,word.id,word.id.slice(word.prefix.length),word.roots.answer,word.zh][kind];
    const distractors=[word.meanings,word.distractors,word.sounds,null,null,word.roots.distractors][kind];
    const options=distractors?shuffle([answer,...distractors]):[];
    return {word,kind,variant,answer,options,label:labels[kind],heard:false,hint:false,result:null};
  }
  function create(deck,current,number=0) {
    // In each pair of rounds the three words take six complementary tasks.
    // Rotate roles on the next pair. Never reuse a target inside a round.
    const n=Math.floor(number/2);
    const tasks=number%2 ? [0,5,4] : [1,2,3];
    const chosen=[current,...deck.filter(w=>w!==current)].slice(0,3);
    return shuffle(chosen.map((w,i)=>question(w,tasks[(i+n)%3],Math.floor(n/3))));
  }
  function retry(rows) {
    return rows.map(({word,kind,variant=0})=>question(word,kind,variant+1));
  }
  function submit(q,input,method="typed") {
    if(q.result || (q.kind===2&&!q.heard))return false;
    const value=input.trim().toLowerCase();
    if(!value && method!=="skip")return false;
    const accepted=q.kind===6?[q.answer,...q.word.synonyms]:[q.answer];
    const correct=method!=="skip" && accepted.includes(value);
    const feedback=q.kind===4?q.answer+"（完整词 "+q.word.id+"）":q.answer;
    const assisted=!!q.hint;
    const recognition=method==="choice";
    q.result={value,correct,assisted,recognition,method,
      independent:correct&&!assisted&&!recognition,
      message:correct?(assisted?"提示后答对":recognition?"辨认正确":"独立答对"):"是 "+feedback};
    return true;
  }
  return {labels,shuffle,question,create,retry,submit};
})();
if(typeof module!=="undefined")module.exports=quizEngine;

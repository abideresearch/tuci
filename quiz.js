// Persisted kinds 0–5 retain their original meaning. Kind 6 is written translation and 7 is contextual word formation.
const quizEngine = (() => {
  const labels = ["英文辨义","语境填词","听音写词","回忆拼写","补全单词","词根辨义","默写词义","词形运用","易混辨析"];
  function shuffle(values) {
    const copy=[...values];
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function question(word,kind,variant=0) {
    if(!word.roots)return {word,kind,variant,pending:true};
    const form=variant%2?word.alternate:word.form;
    const pair=word.pair;
    const answer=[word.zh,word.id,word.id,word.id,word.id.slice(word.prefix.length),word.roots.answer,word.zh,form?.answer,variant%2?pair?.[0]:word.id][kind];
    const distractors=[word.meanings,word.distractors,word.sounds,null,null,word.roots.distractors][kind];
    const options=kind===8?shuffle([word.id,pair[0]]):distractors?shuffle([answer,...distractors]):[];
    return {word,kind,variant,form,answer,options,label:labels[kind],heard:false,hint:false,result:null};
  }
  // Preserve the six-skill rotation, avoiding duplicate offsets in shorter courses.
  const offsets=size=>size<5?[0,1,2,3]:[0,2,4,1];
  function cycle(previous=[],skills=[0,1,2,3,4,5]){
    const order=shuffle(skills);
    for(let i=0;i<order.length;i++){
      if(offsets(order.length).every(n=>order[n%order.length]!==previous[(n+order.length-1)%order.length]))break;
      order.push(order.shift());
    }
    return order;
  }
  function create(deck,current,number=0,order=cycle()){
    const chosen=deck.slice(0,4);
    if(!chosen.includes(current))chosen[0]=current;
    return shuffle(chosen.map((w,i)=>question(w,order[(number+offsets(order.length)[i])%order.length],Math.floor(number/order.length))));
  }
  function retry(rows) {
    return rows.map(({word,kind,variant=0})=>question(word,kind,variant+1));
  }
  function submit(q,input,method="typed") {
    if(q.result || (q.kind===2&&!q.heard))return false;
    const value=input.trim().toLowerCase();
    if(!value && method!=="skip")return false;
    const accepted=q.kind===6?[q.answer,...q.word.synonyms]:[q.answer];
    if(q.kind===7){
      const variants={volcanoes:"volcanos",plateaus:"plateaux",spectra:"spectrums",artifacts:"artefacts"};
      if(variants[q.answer])accepted.push(variants[q.answer]);
    }
    if(q.answer==="artifact"&&method==="typed")accepted.push("artefact");
    const correct=method!=="skip" && accepted.includes(value);
    const feedback=q.kind===4?q.answer+"（完整词 "+q.word.id+"）":q.answer;
    const assisted=!!q.hint;
    const recognition=method==="choice";
    q.result={value,typed:input.trim(),correct,assisted,recognition,method,
      independent:correct&&!assisted&&!recognition,
      message:correct?(assisted?"提示后答对":recognition?"辨认正确":"独立答对"):"是 "+feedback};
    return true;
  }
  // Align from the start so a missing letter does not shift all later marks.
  // Adjacent transpositions count as one operation, preserving both original letters.
  function align(input,expected){
    const a=Array.from(input),b=Array.from(expected);
    const same=(i,j)=>a[i].toLowerCase()===b[j];
    const cost=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
    const swap=(i,j)=>i+1<a.length&&j+1<b.length&&same(i,j+1)&&same(i+1,j);
    for(let i=a.length;i>=0;i--){
      for(let j=b.length;j>=0;j--){
        if(i===a.length)cost[i][j]=b.length-j;
        else if(j===b.length)cost[i][j]=a.length-i;
        else if(same(i,j))cost[i][j]=cost[i+1][j+1];
        else cost[i][j]=1+Math.min(cost[i+1][j],cost[i][j+1],cost[i+1][j+1],
          swap(i,j)?cost[i+2][j+2]:Infinity);
      }
    }
    const parts=[];
    let i=0,j=0;
    function add(kind,n,m){
      const typed=a.slice(i,i+n).join(""),correct=b.slice(j,j+m).join("");
      const prev=parts[parts.length-1];
      if(prev?.kind===kind&&kind!=="swap"){
        prev.typed+=typed;prev.correct+=correct;
      }else parts.push({kind,typed,correct});
      i+=n;j+=m;
    }
    while(i<a.length||j<b.length){
      const next=cost[i][j]-1;
      if(i<a.length&&j<b.length&&same(i,j))add("same",1,1);
      else if(swap(i,j)&&cost[i+2][j+2]===next)add("swap",2,2);
      else if(i<a.length&&cost[i+1][j]===next)add("extra",1,0);
      else if(j<b.length&&cost[i][j+1]===next)add("missing",0,1);
      else add("wrong",1,1);
    }
    return parts;
  }
  return {labels,shuffle,question,cycle,create,retry,submit,align};
})();
if(typeof module!=="undefined")module.exports=quizEngine;

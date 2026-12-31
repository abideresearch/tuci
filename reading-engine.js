// Reading exercises can be built from one loaded passage or the full editorial collection.
function readingEngine(library,ids=Object.keys(library)){
  function make(id,variant=0){
    const {title,text,note}=library[id];
    let next=text.indexOf(".")+1,count=0;
    const gaps=[];
    for(const match of text.slice(next).matchAll(/[A-Za-z]+/g)){
      if(++count%2)continue;
      const word=match[0], cut=Math.floor(word.length/2);
      gaps.push({word,prefix:word.slice(0,cut),answer:word.slice(cut),start:next+match.index});
      if(gaps.length===10)break;
    }
    // A separate vocabulary drill moves to later sentences, preserving the
    // original alternating sequence for the Complete the Words exercise.
    if(variant===1){
      const tail=gaps.at(-1).start;
      const pool=Array.from(text.matchAll(/[A-Za-z]{4,}/g))
        .filter(m=>m.index>tail&&m[0]===m[0].toLowerCase());
      gaps.length=0;
      for(let i=0;i<10;i++){
        const m=pool[Math.floor(i*(pool.length-1)/9)];
        const word=m[0],cut=Math.floor(word.length/2);
        gaps.push({word,prefix:word.slice(0,cut),answer:word.slice(cut),start:m.index});
      }
    }
    return {id,title,text,note,gaps,variant};
  }
  function grade(passage,values){
    return passage.gaps.map(({word,prefix,answer},i)=>{
      const typed=String(values[i]??"").trim();
      return {word,prefix,answer,typed,correct:typed.toLowerCase()===answer.toLowerCase()};
    });
  }
  return {make,grade,ids, title:id=>library[id].title};
}
if(typeof module!=="undefined")module.exports=readingEngine;

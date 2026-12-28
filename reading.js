// Original micro-readings. One complete opening sentence, then ten alternating gaps.
// A passage score describes the text as a whole, never ten reviews of its topic word.
const Reading=(()=>{
  const library={
    photosynthesis:{
      title:"A Leaf in the Dark",
      text:"A scientist covers part of a green leaf with a strip of black paper before sunrise. During photosynthesis, plants use light energy to make sugars from carbon dioxide and water. Some of these sugars are stored as starch. After a sunny day, the scientist removes the strip and tests the leaf for starch. The exposed areas turn dark blue, while the covered strip stays pale. This difference reveals where the leaf received enough light to produce new sugars.",
      note:"先看末句的 light，再回到第二句。植物把光能用于合成糖，其中一部分会以淀粉的形式储存。实验检测的是淀粉。"
    },
    pollination:{
      title:"An Orchard in Bloom",
      text:"Apple growers often plant several varieties of trees in the same orchard. During pollination, bees carry pollen from the anthers of one flower to the stigma of another. These tiny grains often stick to the hairs on a visiting bee. Many apple trees need pollen from a different variety to produce fruit. If the two varieties bloom at different times, even a large population of bees may be unable to help the grower.",
      note:"抓住 carry … from … to …。花药提供花粉，柱头接收花粉。不同品种的花期还要重合，蜜蜂才能在它们之间传粉。"
    },
    erosion:{
      title:"A River After a Storm",
      text:"After a storm, a farmer notices that the edge of a field has disappeared into the river. This erosion happens when moving water loosens soil and carries it downstream. Plant roots can slow this process by holding the soil together. To see how much land is lost each year, the farmer places a row of posts several meters from the bank. After each flood, the distance between the posts and the river becomes a little shorter.",
      note:"it 指刚才被冲松的 soil。by 后面用 holding，说明树根怎样减缓侵蚀。最后两句用木桩到河岸的距离衡量土地流失。"
    }
  };
  function make(id){
    const {title,text,note}=library[id];
    let next=text.indexOf(".")+1,count=0;
    const gaps=[];
    for(const match of text.slice(next).matchAll(/[A-Za-z]+/g)){
      if(++count%2)continue;
      const word=match[0], cut=Math.floor(word.length/2);
      gaps.push({word,prefix:word.slice(0,cut),answer:word.slice(cut),start:next+match.index});
      if(gaps.length===10)break;
    }
    return {id,title,text,note,gaps};
  }
  function grade(passage,values){
    return passage.gaps.map(({word,prefix,answer},i)=>{
      const typed=String(values[i]??"").trim();
      return {word,prefix,answer,typed,correct:typed.toLowerCase()===answer};
    });
  }
  return {make,grade,ids:Object.keys(library)};
})();
if(typeof module!=="undefined")module.exports=Reading;

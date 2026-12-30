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
      text:"Apple growers often plant several varieties of trees in the same orchard. In spring, during pollination, bees carry pollen from the anthers of one flower to the stigma of another. These tiny grains often stick to the hairs on a visiting bee. Many apple trees need pollen from a different variety to produce fruit. If the two varieties bloom at different times, even a large population of bees may be unable to help the grower.",
      note:"抓住 carry … from … to …。花药提供花粉，柱头接收花粉。不同品种的花期还要重合，蜜蜂才能在它们之间传粉。"
    },
    erosion:{
      title:"A River After a Storm",
      text:"After a storm, a farmer notices that the edge of a field has disappeared into the river. Along the exposed bank, this erosion happens when moving water loosens soil and carries it downstream. Plant roots can slow this process by holding the soil together. To see how much land is lost each year, the farmer places a row of posts several meters from the bank. After each flood, the distance between the posts and the river becomes a little shorter.",
      note:"it 指刚才被冲松的 soil。by 后面用 holding，说明树根怎样减缓侵蚀。最后两句用木桩到河岸的距离衡量土地流失。"
    },
  "germination": {
    "title": "The First Root",
    "text": "A class places dry beans on damp paper in two clear jars. Under these warm conditions, seed germination begins when the beans absorb water and their outer coats start to soften. The first visible sign of growth is a small root that pushes through the coat. This root anchors the seedling and takes up water. By counting the beans with visible roots each morning, students can compare the two jars without waiting for leaves to appear.",
    "note": "看见白色胚根突破种皮就可以计数。别把长出叶片当作唯一的萌发标志。"
  },
  "dispersal": {
    "title": "A Ride Across the Meadow",
    "text": "A patch of wildflowers grows beside a narrow path used by deer. In nature, seed dispersal sometimes depends on animals that never eat the fruit. Small hooks on its surface catch on the hair of a passing animal. The fruit may stay there until the deer rubs against a tree far away. Researchers can estimate how far these travelers go by walking through the same meadow in wool socks and checking where the fruits fall off.",
    "note": "先找动作 catch 和 rub，再还原果实如何搭便车。动物不用吃下果实也能帮忙。"
  },
  "decomposition": {
    "title": "Two Bags of Leaves",
    "text": "Scientists fill two mesh bags with equal amounts of fallen leaves. Over the following weeks, the decomposition of these leaves releases nutrients into the soil as microbes break down complex compounds. One bag has large openings that allow small animals to enter. The other has much finer mesh. After several months, the researchers dry and weigh the remaining material. A difference in mass may reveal how much the animals helped the microbes by shredding the leaves.",
    "note": "两袋起始质量相同，网眼大小不同。把剩下的叶片烘干再称量，可以减少水分差异的干扰。"
  },
  "evaporation": {
    "title": "Salt on the Shore",
    "text": "Shallow pools often form on rocky shores when the tide goes out. Between tides, the relatively slow process of evaporation removes water from each pool, but the dissolved salts remain behind. The concentration of salt therefore rises until the next high tide brings in fresh seawater. Small animals trapped in a pool must tolerate these changes. A deep pool usually loses a smaller fraction of its water during the same period, so its salt concentration changes more slowly.",
    "note": "水分离开，盐留在原处。浓度上升不一定意味着盐的总量增加。"
  },
  "condensation": {
    "title": "A Foggy Pair of Glasses",
    "text": "A student wearing glasses walks into a warm building on a cold morning. Within seconds, the condensation on the lenses comes from water vapor in the indoor air. When that air touches the cold surface, it cools and tiny droplets form. These droplets scatter light and make the lenses appear cloudy. As the glasses gradually warm up, the droplets disappear. After a few minutes, the student can see clearly again without wiping the lenses.",
    "note": "注意水分来自室内空气。镜片温度的变化解释了为什么眼镜先变模糊又恢复清晰。"
  },
  "precipitation": {
    "title": "Measuring a Snowy Winter",
    "text": "Two mountain towns receive the same depth of snow during a storm. Even at equal depths, total precipitation can still differ because fresh snow contains varying amounts of air. To compare the two locations, researchers collect samples of snow from equal areas and melt them. The depth of the resulting water gives a common unit of measurement. A thin layer of wet snow can supply more water than a much thicker layer of dry powder.",
    "note": "比较降水量时，关键是融化后的水深。积雪同样厚，含水量也可能不同。"
  },
  "glacier": {
    "title": "Moving Ice",
    "text": "A row of markers once stretched in a perfectly straight line across an alpine valley. Over the course of several summers, the glacier carried these markers downhill at different speeds. Ice near the center moved faster than ice along the edges because the valley walls resisted movement. By the end of the summer, the markers formed a curve. Repeated measurements of their positions allowed researchers to estimate how rapidly different parts of the ice were moving.",
    "note": "中间的冰移动较快，两边受到谷壁阻碍。标杆从直线变成曲线，揭示了冰体各处的速度差。"
  },
  "iceberg": {
    "title": "Floating Mountains",
    "text": "A small scientific research vessel approaches a block of ice floating off the coast of Greenland. Seen from the deck, an iceberg may look small above the waves even when its hidden base extends far below the surface. The difference in density between ice and seawater explains why only a small portion is visible. To map the submerged part safely, the crew sends out an instrument that uses sound waves to measure distances underwater.",
    "note": "above 和 below 对照。先解释冰山为什么只露出一角，再看船员怎样用声波测量。"
  },
  "avalanche": {
    "title": "Layers on a Slope",
    "text": "A hillside can look perfectly smooth after a night of heavy snowfall. In some mountain regions, an avalanche may begin when fresh snow rests on top of an older layer that has very little strength. Even the weight of a single skier can sometimes cause that weak layer to collapse. A crack then spreads across the slope, releasing a broad sheet of snow. Researchers examine the layers in small test pits to assess this danger.",
    "note": "定位 weak layer。表面平整不等于内部稳定，关键在于新雪下面的薄弱层。"
  },
  "volcano": {
    "title": "A Growing Island",
    "text": "Some of the largest islands in the central Pacific began as mountains on the ocean floor. As new islands gradually rise above the waves, each volcano grows when molten rock reaches the surface and cools into solid layers. Over many thousands of years, repeated flows can raise the summit above sea level. The newly exposed land is initially bare. Wind and waves gradually break the rock into smaller particles, creating places where the first plants can take root.",
    "note": "注意时间尺度。一次熔岩流只增加一层岩石，许多次累积才可能让山顶露出海面。"
  },
  "eruption": {
    "title": "Ash in the Ice",
    "text": "A very thin gray band appears in a long cylinder of ice taken from Greenland. Thousands of miles away, an eruption can send fine ash high into the atmosphere, where strong winds carry tiny particles across great distances. Some particles eventually fall onto snow and become buried under later storms. Since the chemical composition of ash varies among volcanoes, scientists can sometimes match a buried layer to a particular event thousands of kilometers away.",
    "note": "从冰芯中的灰带倒推来源。风解释传播距离，化学组成帮助辨别源头。"
  },
  "crater": {
    "title": "Water at the Summit",
    "text": "Visitors climbing a large, long inactive volcano sometimes find a lake near the top. At this great height, the crater acts like a bowl that collects rain and melting snow. Water can remain there only if the floor of the hollow slows drainage. Fine clay may seal cracks in the rock and help keep the lake full. On another mountain, equally heavy rainfall may leave no lake because the water escapes through openings below.",
    "note": "先看地形能否集水，再看底部是否漏水。同样多的雨不一定形成同样的湖。"
  },
  "camouflage": {
    "title": "Hidden on the Bark",
    "text": "A small brown moth with folded wings rests on the trunk of an old tree. As long as the moth stays completely still, its camouflage works because the patterns on its wings resemble the patches of light and shadow on the bark. When the moth lands on a pale wall, the same markings make it easy to see. This contrast helps explain why researchers who study protective colors must also consider the surfaces on which an animal usually rests.",
    "note": "同一只蛾换了背景就变得显眼。伪装是否有效，取决于身体和背景之间的关系。"
  },
  "migration": {
    "title": "When to Leave",
    "text": "In late summer many northern birds begin to eat more than usual. For some northern birds, their migration may take them across large areas where food and fresh water are difficult to find. Before they leave, the birds store extra energy as fat. Some species can nearly double their body mass before a long flight. Others make frequent stops along the way, which makes the protection of feeding sites especially important for their survival.",
    "note": "找出两种长途飞行策略。一种在起飞前大量储能，另一种靠沿途停歇补给。"
  },
  "hibernation": {
    "title": "A Long Winter Underground",
    "text": "A tiny ground squirrel spends the coldest months in a burrow beneath the frozen soil. Deep underground, during hibernation its heart beats much more slowly and its body temperature drops close to the temperature of the surrounding earth. These changes reduce the energy needed to stay alive. At intervals the animal warms up and becomes briefly active. Scientists are still investigating why these periods of activity occur despite their considerable energy cost.",
    "note": "注意 despite 引出的疑问。短暂醒来非常耗能，为什么动物还会定期醒来？"
  },
  "predator": {
    "title": "Fear in the Meadow",
    "text": "A line of tall grass separates an open meadow from a dense forest. Near the outer edge of this grassy field, one predator can influence the behavior of many animals without catching any of them. When owls hunt over the meadow, small rodents often spend more time under cover. They may then eat more seeds near the forest edge and fewer seeds in open ground. Over the course of several seasons, this difference can affect where new plants appear.",
    "note": "观察因果链。猫头鹰改变鼠类的觅食地点，间接影响哪些地方有种子留下来发芽。"
  },
  "prey": {
    "title": "Listening Beneath the Snow",
    "text": "A hungry red fox stops suddenly in a field covered with fresh snow. In winter, its prey may be completely hidden from view, but small movements beneath the surface produce faint sounds. By turning its head, the fox can compare what it hears through each ear. Once the animal has located the source of the noise, it jumps into the air and dives headfirst through the snow to catch the moving rodent.",
    "note": "第一处 its 指狐狸，prey 指雪下的啮齿动物。听觉在这里弥补了视觉的局限。"
  },
  "habitat": {
    "title": "Ponds That Disappear",
    "text": "Some frogs lay their eggs in shallow pools that dry up each summer. For several weeks, this temporary habitat offers young frogs protection from fish that would normally eat their eggs. However, the water must remain long enough for tadpoles to develop into adults. If a pool dries out too early, an entire generation may be lost. The timing of rainfall can therefore matter as much as the total amount of rain that falls during the year.",
    "note": "临时水塘的好处是少有鱼类捕食，风险是水可能太早干涸。注意 however 前后的转折。"
  },
  "fossil": {
    "title": "A Trail in Stone",
    "text": "Long before the first birds appeared, other animals left tracks in soft mud. When the mud hardens, each fossil in this trail records the position of one foot at the moment it touched the ground. By measuring the spaces between successive prints, a researcher can estimate the length of each stride. A change in the distance between tracks may suggest that the animal was speeding up, even if none of its bones were preserved.",
    "note": "化石可以保留行为证据。连续足印之间的距离比单个足印更能帮助推断步幅。"
  },
  "sediment": {
    "title": "A Record Beneath the Lake",
    "text": "Each spring a mountain stream carries tiny grains of rock into a quiet lake. As the incoming stream loses speed, the sediment sinks slowly through the water and forms thin layers on the bottom. In years with heavy rainfall, the stream may carry much more material than usual. A thick layer can therefore provide evidence of a particularly wet season. Scientists compare samples from several locations to check whether this pattern extends across the entire lake.",
    "note": "沉积层厚度提供线索。科学家在多个位置取样，以判断厚层是否只是局部现象。"
  },
  "excavation": {
    "title": "A House Under the Field",
    "text": "A farmer discovers pieces of painted pottery while preparing a field for planting. During the next summer, an excavation reveals several stone walls beneath the soil and traces of wooden posts near the entrance. By mapping these features, archaeologists can reconstruct the shape of a building that disappeared centuries ago. A cluster of burned seeds beside a patch of blackened stone offers another clue. This part of the house may once have served as a kitchen.",
    "note": "从遗迹到推论要分两步。墙和柱洞帮助复原房屋轮廓，炭化种子与熏黑的石头提示厨房的位置。"
  },
  "gravity": {
    "title": "A Hammer and a Feather",
    "text": "An astronaut once dropped a hammer and a feather together on the Moon. With no atmosphere to slow the falling objects, lunar gravity pulled both objects toward the surface at the same rate despite the large difference in their masses. Without an atmosphere thick enough to slow the feather, the two objects landed together. On Earth, air resistance has a much greater effect on the feather. Removing the air from a tall glass tube makes it possible to repeat the experiment here.",
    "note": "比较地球和月球的环境。羽毛在空气中落得慢，关键差异是空气阻力。"
  },
  "friction": {
    "title": "A Box on a Ramp",
    "text": "A student places a wooden box on a board and slowly raises one end. At first, static friction keeps the box in place until the slope becomes too steep. The student then covers the board with smooth plastic and repeats the experiment. If the box starts to slide at a smaller angle, the new surface offers less resistance to the start of motion. The angle provides a way to compare the two surfaces.",
    "note": "箱子还没动时，静摩擦力已经在起作用。刚要滑动的角度是两次实验的比较点。"
  },
  "magnetism": {
    "title": "A Compass in the Forest",
    "text": "A hiker holds a magnetic compass level and waits for the needle to settle. Far from any nearby magnets or metal objects, terrestrial magnetism causes the needle to align with the local magnetic field. Even one nearby piece of iron can change that field and cause the needle to point in a different direction. For this reason, hikers are often advised to take a few steps away from vehicles or metal fences before using a compass to choose their route.",
    "note": "指南针响应所在位置的磁场。附近的铁制品能改变局部磁场，从而影响读数。"
  },
  "orbit": {
    "title": "A Satellite Above the Equator",
    "text": "A television antenna can point at the same spot in the sky for years. In this particular case, the orbit of the satellite above the equator allows it to move around Earth at exactly the rate at which Earth rotates. From the ground, the satellite appears to remain in one position. This arrangement makes it possible for a fixed antenna to receive a signal continuously without turning to follow the satellite across the sky.",
    "note": "相对于地面静止，并不意味着卫星没有运动。这里描述的是地球静止轨道。"
  },
  "eclipse": {
    "title": "A Moving Shadow",
    "text": "On certain days a narrow band of darkness travels across the surface of Earth. For observers standing inside that moving dark band, an eclipse of the Sun occurs when the Moon moves between our planet and the Sun. Only people inside the darkest part of the shadow can see the entire solar disk disappear. Observers farther away may see only part of the disk covered. The location of each observer therefore determines how much of the event is visible.",
    "note": "同一次日食，从不同地点观测到的遮挡程度不同。文中的 shadow 是月球投下的影子。"
  },
  "constellation": {
    "title": "Connecting the Stars",
    "text": "Ancient sailors used recognizable patterns of stars to find their way across open water. Under modern international rules, each constellation now occupies a defined region of the sky with boundaries agreed upon by astronomers. The familiar lines drawn between bright stars on maps help people recognize a pattern, but those lines do not mark the official borders. Even a faint star that plays no part in the traditional figure belongs to the region in which it appears.",
    "note": "连线用来辨认图案，边界用来划分天区。暗星即使没有参与图案，也属于相应的天区。"
  }

  };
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
      return {word,prefix,answer,typed,correct:typed.toLowerCase()===answer};
    });
  }
  return {make,grade,ids:Object.keys(library)};
})();
if(typeof module!=="undefined")module.exports=Reading;

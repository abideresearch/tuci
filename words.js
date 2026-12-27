// All lesson content is bundled locally. Media paths are relative to index.html.
const words = [
  {
    question: "叶子里的糖从哪里来？",
    synonyms:["光合","光合过程"],
    contexts:[
      "In clear water, light can reach algae on the lake floor, allowing them to make sugars through ___.",
      "A greenhouse uses lamps in winter so that plants can continue to produce sugars through ___.",
      "Tiny organisms near the ocean surface absorb carbon dioxide during ___ and release oxygen."
    ],
    passages:[
      "At greater depths, less sunlight reaches aquatic plants. This limits the rate of ___ and slows their growth.",
      "A researcher covers one leaf with foil while the plant is in the sun. Without light, ___ cannot take place in the covered leaf."
    ],
    coach: "重音在 syn。读 /θ/ 时舌尖轻触上下齿之间，轻轻送气。",
    id: "photosynthesis", prefix: "photo", subject: "植物学", field: "BOTANY",
    image: "plates/photosynthesis.webp", alt: "阳光照亮叶脉和露珠，叶片剖面可见细胞及绿色小体，右侧有气泡。",
    ipa: {us:"ˌfoʊ.toʊˈsɪn.θə.sɪs", uk:"ˌfəʊ.təʊˈsɪn.θə.sɪs"},
    roots: {
      parts: [["photo-", "光"], ["synthesis", "合成"]],
      origin: "希腊语", note: "photo- 来自希腊语 phōs（光），synthesis 原意是「放到一起」。把两部分连起来，想象叶绿体用光能把原料合成糖。",
      transfer: ["phototropism", "向光性", "photo- 表示光，植物朝光源弯曲生长就是一个例子。"],
      prompt: "photoreceptor 和 photosynthesis 中的 photo- 都指什么？",
      answer: "光", distractors: ["热","水","细胞"],
      hint: "photo- 表示光。photoreceptor 能感受光，photosynthesis 需要光能。"
    },
    zh: "光合作用",
    definition: "The process by which plants use light energy to make sugars from carbon dioxide and water.",
    daily: ["The plant on the windowsill depends on photosynthesis to stay green.", "窗台上的植物靠光合作用保持青翠。"],
    lecture: ["In today's lecture we look at how a leaf converts light into chemical energy. During photosynthesis, chloroplasts capture sunlight, and the plant releases oxygen as a by-product.", "今天我们来看看叶片如何把光能转化为化学能。光合作用过程中，叶绿体吸收光能，植物同时释放出副产物氧气。"],
    visual: "叶面上是露珠。沿着叶脉看向右下方的剖面，细胞里的绿色小体是叶绿体，吸收光能。右侧的小气泡代表释放的氧气。",
    phrases: [["carry out photosynthesis","进行光合作用"],["the rate of photosynthesis","光合作用速率"]],
    family: [["photosynthesize","v. 进行光合作用"],["photosynthetic","adj. 光合作用的"]],
    tip: "叶片用光能合成糖，释放氧气。记住糖储存了能量，氧气是副产物。",
    meanings: ["呼吸作用","蒸腾作用","固氮作用"],
    distractors: ["respiration","transpiration","fermentation"],
    sounds: ["hypothesis","synthesis","photosynthetic"],
    cloze: "Leaves use light to make sugars through ___.",
    complete: "In a dark room, a plant cannot carry out ___ because it has no source of light."
  },
  {
    question: "蜜蜂带走了什么？",
    synonyms:["传粉","傳粉","授粉过程"],
    contexts:[
      "In a vanilla greenhouse, workers transfer pollen by hand because the insects needed for ___ are absent.",
      "In many grasses, wind carries pollen to the stigma. This form of ___ requires no animal visitors.",
      "Bats carry pollen between cactus flowers at night. Their visits make ___ possible."
    ],
    passages:[
      "Some orchids attract insects by mimicking their mates. Pollen sticks to the visitors, which can then carry out ___ at another flower.",
      "A gardener transfers pollen from an anther to a stigma with a brush. This technique is known as hand ___."
    ],
    coach: "重读 /neɪ/，把末尾的 /ʃən/ 读短一点。",
    id: "pollination", prefix: "polli", subject: "植物学", field: "BOTANY",
    image: "plates/pollination.webp", alt: "一只沾满金色花粉的蜜蜂飞向另一朵盛开的橙色花。",
    ipa: {us:"ˌpɑː.ləˈneɪ.ʃən", uk:"ˌpɒl.əˈneɪ.ʃən"},
    roots: {
      parts: [["pollin-", "花粉"], ["-ation", "过程"]],
      origin: "拉丁语", note: "英语 pollen 表示「花粉」。它的拉丁语词干是 pollin-。后缀 -ation 常表示动作或过程。记住蜜蜂把花粉送到柱头上的那一刻。",
      transfer: ["pollinator", "传粉者", "pollination 指传粉这个过程，pollinator 指帮助传粉的动物，例如蜜蜂。"],
      prompt: "pollinator 和 pollination 共有的词干 pollin- 指什么？",
      answer: "花粉", distractors: ["花蜜","蜜蜂","种子"],
      hint: "pollin- 与 pollen（花粉）同源。蜜蜂是传粉者，携带的是花粉。"
    },
    zh: "授粉",
    definition: "The transfer of pollen from an anther to a stigma in a flowering plant.",
    daily: ["Bees help with pollination in our apple orchard.", "蜜蜂帮我们果园里的苹果树授粉。"],
    lecture: ["In many plants, pollination occurs when a bee carries pollen from the anther of one flower to the stigma of another.", "许多植物都靠蜜蜂传粉。蜜蜂把花粉从一朵花的花药带到另一朵花的柱头上，授粉就完成了。"],
    visual: "看蜜蜂身上细小的金色颗粒。花粉落到花朵中央的柱头上，就完成了授粉。",
    phrases: [["cross-pollination","异花授粉"],["insect pollination","昆虫传粉"]],
    family: [["pollinate","v. 给…授粉"],["pollinator","n. 传粉者"]],
    tip: "授粉指花粉到达柱头。受精（fertilization）发生在之后。听到这两个词时，留意讲者在描述哪一步。",
    meanings: ["发芽","受精","种子传播"],
    distractors: ["germination","fertilization","dispersal"],
    sounds: ["population","pollution","pollinator"],
    cloze: "When pollen reaches the stigma of the flower, ___ has taken place.",
    complete: "Some flowers attract bees with nectar. As the insects visit each flower, they transfer pollen and help with ___."
  },
  {
    question: "河水把岸边的土带到哪儿了？",
    synonyms:["侵蝕","侵蚀作用","侵蝕作用","冲蚀"],
    contexts:[
      "After the wildfire, rain washed the exposed soil downhill. The loss of vegetation had accelerated ___.",
      "On this dry plain, wind carries away loose grains of soil, causing severe ___.",
      "A moving glacier scrapes away rock and carries the fragments downhill. This is an example of ___."
    ],
    passages:[
      "Farmers plant rows of trees to slow the wind. By keeping loose soil in place, these trees reduce wind ___.",
      "Roots bind the soil on steep hillsides. When a forest is cleared, heavy rain often increases soil ___."
    ],
    coach: "重音在第二个音节。读 /ʒ/ 时保持声带振动，像英语 vision 中的 s。",
    id: "erosion", prefix: "ero", subject: "地质学", field: "GEOLOGY",
    image: "plates/erosion.webp", alt: "河水掏空了草根下的河岸，土块落入水中，黄褐色泥沙沿水流散开。",
    ipa: {us:"ɪˈroʊ.ʒən", uk:"ɪˈrəʊ.ʒən"},
    roots: {
      parts: [["e-", "去掉"], ["ros-", "啃蚀"], ["-ion", "过程"]],
      origin: "拉丁语", note: "拉丁语 rōdere 意为「啃咬」。词根在 erode 中写作 rod，在 erosion 中变为 ros。想象水流一口口啃掉河岸。",
      transfer: ["corrosion", "腐蚀", "corrode 和 corrosion 也有 rod 与 ros 的变化。想象锈迹一点点吃掉金属。"],
      prompt: "erosion 和 corrosion 里的 ros- 原本让人联想到哪个动作？",
      answer: "啃咬", distractors: ["堆积","凝结","弯曲"],
      hint: "rod 和 ros 都有「啃咬」的意思。水流侵蚀河岸，锈蚀损耗金属。"
    },
    zh: "侵蚀",
    definition: "The gradual wearing away and removal of soil or rock by water, wind, or ice.",
    daily: ["Heavy rain caused erosion along the riverbank.", "大雨使河岸受到侵蚀。"],
    lecture: ["Look at the outside of this bend. The water moves faster here, so erosion gradually wears away the bank and carries sediment downstream.", "看看这处河湾的外侧。这里水流较快，河岸逐渐受到侵蚀，泥沙被带往下游。"],
    visual: "看悬空的草根。原来包住它们的泥土被水冲走了。土块从缺口落下，变成水中那道黄褐色的泥沙，随水流向下游。这个过程就是 erosion（侵蚀）。",
    phrases: [["soil erosion","土壤侵蚀"],["prevent erosion","防止侵蚀"]],
    family: [["erode","v. 侵蚀"],["erosive","adj. 有侵蚀力的"]],
    tip: "水流冲走河岸的泥土是 erosion（侵蚀）。金属生锈属于 corrosion（腐蚀）。",
    meanings: ["沉积","蒸发","凝结"],
    distractors: ["deposition","evaporation","condensation"],
    sounds: ["eruption","illusion","corrosion"],
    cloze: "The river slowly wears away the outer bank by ___.",
    complete: "Waves carry sand away from this beach. Over many years, coastal ___ has made the beach much narrower."
  }
];
if (typeof module !== "undefined") module.exports = words;

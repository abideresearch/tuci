// Stable IDs define the boundaries. Random order uses the same set sizes.
const DeckIndex=(()=>{
  const groups=[
    {"title":"自然初探","ids":["photosynthesis","pollination","erosion"]},
    {"title":"种子与落叶","ids":["germination","dispersal","decomposition"]},
    {"title":"水的循环","ids":["evaporation","condensation","precipitation"]},
    {"title":"冰雪世界","ids":["glacier","iceberg","avalanche"]},
    {"title":"火山内外","ids":["volcano","eruption","crater"]},
    {"title":"动物生存","ids":["camouflage","migration","hibernation"]},
    {"title":"生态关系","ids":["predator","prey","habitat"]},
    {"title":"地下线索","ids":["fossil","sediment","excavation"]},
    {"title":"力与运动","ids":["gravity","friction","magnetism"]},
    {"title":"夜观星空","ids":["orbit","eclipse","constellation"]},
    {"title":"河流入海","ids":["delta","tributary","estuary"]},
    {"title":"潮水与珊瑚","ids":["tide","current","reef"]},
    {"title":"水旱与调蓄","ids":["drought","flood","reservoir"]},
    {"title":"森林的变化","ids":["canopy","biodiversity","deforestation"]},
    {"title":"适应与共生","ids":["adaptation","competition","symbiosis"]},
    {"title":"寄生与群居","ids":["parasite","host","colony"]},
    {"title":"细胞内部","ids":["cell","nucleus","membrane"]},
    {"title":"从组织到骨骼","ids":["tissue","organ","skeleton"]},
    {"title":"身体的运转","ids":["respiration","circulation","digestion"]},
    {"title":"地壳运动","ids":["earthquake","fault","tsunami"]},
    {"title":"认石寻踪","ids":["mineral","granite","limestone"]},
    {"title":"俯瞰地貌","ids":["canyon","plateau","basin"]},
    {"title":"浮沉之间","ids":["density","buoyancy","pressure"]},
    {"title":"热如何传递","ids":["conduction","convection","radiation"]},
    {"title":"光的路径","ids":["reflection","refraction","spectrum"]},
    {"title":"遗址里的线索","ids":["artifact","inscription","ruins"]},
    {"title":"山间农田","ids":["agriculture","irrigation","terrace"]},
    {"title":"远方的货物","ids":["trade","currency","transportation"]},
    {"title":"从发明到制造","ids":["innovation","automation","manufacturing"]},
    {"title":"电从哪里来","ids":["turbine","generator","battery"]},
    {"title":"修复与保护","ids":["recycling","conservation","restoration"]},
    {"title":"提问与验证","ids":["observation","hypothesis","experiment"]},
    {"title":"数据与证据","ids":["evidence","sample","variable","measurement"]},
    {"title":"研究起点","ids":["research","method","approach","technique"]},
    {"title":"收集资料","ids":["data","survey","analysis","statistics"]},
    {"title":"检验结论","ids":["theory","assumption","prediction","outcome"]},
    {"title":"数量关系","ids":["ratio","proportion","percentage","sum"]},
    {"title":"控制误差","ids":["accuracy","error","bias","deviation"]},
    {"title":"分类整理","ids":["category","feature","aspect","attribute"]},
    {"title":"论证逻辑","ids":["concept","principle","logic","inference"]},
    {"title":"比较说明","ids":["contrast","analogy","similarity","difference"]},
    {"title":"篇章写作","ids":["topic","theme","context","structure"]},
    {"title":"学术论文","ids":["thesis","abstract","summary","conclusion"]},
    {"title":"文献引用","ids":["source","reference","citation","author"]},
    {"title":"记录出版","ids":["journal","publication","article","edition"]},
    {"title":"课堂学习","ids":["lecture","assignment","project","grade"]},
    {"title":"阅读工具","ids":["chapter","section","paragraph","index"]},
    {"title":"图文表达","ids":["chart","illustration","image","symbol"]},
    {"title":"学术交流","ids":["debate","perspective","comment","response"]},
    {"title":"学习策略","ids":["goal","strategy","task","priority"]},
    {"title":"时间管理","ids":["schedule","period","interval","duration"]},
    {"title":"团队协作","ids":["team","partner","colleague","participant"]},
    {"title":"学术机构","ids":["institute","academy","department","administration"]},
    {"title":"物质组成","ids":["element","compound","chemical","component"]},
    {"title":"物理尺度","ids":["volume","dimension","area","layer"]},
    {"title":"系统运转","ids":["function","mechanism","process","cycle"]},
    {"title":"技术设备","ids":["technology","device","equipment","instrument"]},
    {"title":"数据处理","ids":["input","output","code","file"]},
    {"title":"网络通信","ids":["network","channel","communication","transmission"]},
    {"title":"城市建设","ids":["design","construction","foundation","site"]},
    {"title":"交通出行","ids":["vehicle","route","transit","access"]},
    {"title":"资源供应","ids":["resource","energy","supply","consumption"]},
    {"title":"环境变化","ids":["environment","impact","factor","consequence"]},
    {"title":"生物演变","ids":["evolution","variation","survival","diversity"]},
    {"title":"生命发展","ids":["generation","individual","population","species"]},
    {"title":"自然现象","ids":["phenomenon","pattern","distribution","range"]},
    {"title":"变化过程","ids":["phase","shift","trend","decline"]},
    {"title":"地理空间","ids":["region","location","zone","boundary"]},
    {"title":"社会文化","ids":["community","culture","tradition","identity"]},
    {"title":"习俗观念","ids":["norm","attitude","belief","value"]},
    {"title":"历史变迁","ids":["decade","revolution","transformation","transition"]},
    {"title":"国家治理","ids":["government","authority","policy","regulation"]},
    {"title":"法律制度","ids":["law","contract","consent","restriction"]},
    {"title":"经济发展","ids":["economy","sector","industry","labor"]},
    {"title":"国际市场","ids":["export","finance","commodity","exchange"]},
    {"title":"个人财务","ids":["income","credit","fee","purchase"]},
    {"title":"投资回报","ids":["investment","fund","revenue","benefit"]},
    {"title":"公共支持","ids":["grant","subsidy","aid","welfare"]},
    {"title":"工作选择","ids":["job","occupation","expert","role"]},
    {"title":"决策取舍","ids":["option","alternative","choice","criterion"]},
    {"title":"困难与对策","ids":["issue","challenge","conflict","solution"]},
    {"title":"风险管理","ids":["risk","security","stability","recovery"]},
    {"title":"心理认知","ids":["psychology","intelligence","perception","motivation"]}
  ];
  function create(deck,sets=groups){
    const offsets=[],positions=[],seen=new Set();
    for(const [n,group] of sets.entries()){
      offsets.push(positions.length);
      if(!group.ids.length)throw Error("Empty set");
      for(const id of group.ids){
        if(seen.has(id)||deck[positions.length]?.id!==id)throw Error("Invalid deck index: "+id);
        positions.push(n);seen.add(id);
      }
    }
    if(positions.length!==deck.length)throw Error("Incomplete deck index");
    const groupIndex=pos=>positions[pos];
    const groupAt=(items,n)=>items.slice(offsets[n],offsets[n+1]);
    const convert=(page,toTen)=>toTen?Math.floor(offsets[page]/10):groupIndex(page*10);
    return {themes:sets.map(g=>g.title),groupAt,groupIndex,convert};
  }
  return {create,groups};
})();
if(typeof module!=="undefined")module.exports=DeckIndex;

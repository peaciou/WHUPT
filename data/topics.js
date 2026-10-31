/*
 * WHUPT 技术点 / 知识地图
 * ------------------------------------------------------------------
 * 自动化流程从新资料中提炼技术点后，先写在这里，状态用：
 *   "todo"    待补充 —— 已确认有价值，等待整理
 *   "doing"   整理中 —— 正在写
 *   "done"    已归档 —— 已有足够资料或已完成整理
 *
 * 字段：
 *   scope       这个技术点包括什么
 *   difference  与现有网站/资料的区别度与差异说明
 *   level       差异度：高 / 中 / 低
 *   related     关联资料 id（来自 data/resources.js）
 *
 * 新增后运行：node tools/check.mjs
 */
window.WHUPT_TOPICS = {
  updated: "2026-10-31",
  topics: [
    /* @topics:start */
    {
      "id": "topic-inverse-piezo-chain",
      "title": "逆压电效应 → 板振动 → 可听噪声的完整链路",
      "status": "todo",
      "level": "中",
      "scope": "从逆压电应变、MLCC 本体与 PCB 的耦合振动，到板件辐射声压的推导与量级估算；解释为何 20 Hz–20 kHz 的电源纹波会变成人耳可闻的声音。",
      "difference": "现有资料以综述和工程案例为主，缺少一条从材料本构到声压级的连续推导。与现有条目差异度中等，适合作为入门主线。",
      "related": ["video-youtube-piezo", "paper-review-singing", "wiki-piezo"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-classii-bias",
      "title": "Class II 陶瓷的偏压、温度与老化特性",
      "status": "todo",
      "level": "高",
      "scope": "BaTiO3 基高介电常数陶瓷的直流偏压效应、温度系数、老化与交流场强依赖；这些特性如何放大或抑制振动噪声。",
      "difference": "站内只有「钛酸钡」「陶瓷电容」两个百科入口，尚无器件级曲线与选型数据。差异度高。",
      "related": ["wiki-batio3", "wiki-mlcc", "app-samsung-classii"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-measurement-toolbox",
      "title": "唱歌电容的测量与定位方法对比",
      "status": "todo",
      "level": "中",
      "scope": "激光多普勒测振、加速度计、近场声压扫描、PCB 模态测试与电-声传递函数；各自适用频段、精度与成本。",
      "difference": "已有 3 篇论文分别使用不同测量手段，但缺少横向对比表与复现步骤。差异度中等。",
      "related": ["paper-measurement-pdn", "paper-measurement-mobile", "paper-correlation"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-mitigation-checklist",
      "title": "MLCC 声学噪声降噪设计清单",
      "status": "doing",
      "level": "中",
      "scope": "电容布局与极性、PCB 叠层与固定、封装/灌封、C0G 替代、多电容并联与尺寸选择、电源纹波治理。",
      "difference": "应用文章给出了零散方案，尚未整理成可按项目勾选的清单。差异度中等，落地价值高。",
      "related": ["app-samsung-classii", "app-ti-power", "app-tdk-lead", "paper-design-mitigation"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-simulation",
      "title": "MLCC 声学噪声的仿真建模路径",
      "status": "todo",
      "level": "高",
      "scope": "压电本构与谐响应分析、等效电路-声学耦合、COMSOL/ANSYS 建模步骤、材料参数与边界条件。",
      "difference": "现有仅 1 篇仿真与表征论文，缺少可复现的建模入门材料。差异度高。",
      "related": ["paper-simulation-characterization", "paper-prediction-mobile"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-pdn-tradeoff",
      "title": "PDN 去耦与声学噪声的权衡",
      "status": "todo",
      "level": "中",
      "scope": "去耦电容数量/位置对 PDN 阻抗与板振动的影响；如何在满足电源完整性的同时降低可听噪声。",
      "difference": "站内只有 1 篇布局设计指南，缺少阻抗曲线与噪声的联合优化案例。差异度中等。",
      "related": ["paper-decoupling-layout", "paper-measurement-pdn"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-reliability",
      "title": "振动、微裂纹与 MLCC 长期可靠性",
      "status": "todo",
      "level": "高",
      "scope": "机械振动/热循环导致的微裂纹、绝缘电阻退化、击穿与寿命模型；声学噪声是否只是「听感问题」。",
      "difference": "现有资料几乎只讨论声学表现，可靠性维度基本空白。差异度高。",
      "related": ["app-murata-faq", "paper-vibration-control"],
      "added": "2026-10-31"
    },
    {
      "id": "topic-basics",
      "title": "压电效应、铁电性与电致伸缩的概念边界",
      "status": "done",
      "level": "低",
      "scope": "正/逆压电效应、铁电性、电致伸缩的区别与联系，以及它们在 Class II MLCC 中的共同作用。",
      "difference": "已由「压电效应」「铁电性」「电致伸缩」三个百科条目覆盖，可作为后续内容的基线。",
      "related": ["wiki-piezo", "wiki-ferroelectricity", "wiki-electrostriction"],
      "added": "2026-10-31"
    }
    /* @topics:end */
  ]
};

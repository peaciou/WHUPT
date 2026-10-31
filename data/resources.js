/*
 * WHUPT 资料数据（唯一数据源）
 * ------------------------------------------------------------------
 * 新增一条网页链接：复制任意一行 resource，改 id / title / url / category / tags 即可。
 * 新增一个本地文件：把文件放进 files/，把 url 换成 file: "files/文件名.pdf"。
 * 新增分类：在 categories 里加一项，再到 resources 里使用它的 id。
 * 详细步骤见 docs/新增资料指南.md；改完运行：node tools/check.mjs
 *
 * 字段说明：
 *   id        必填，全站唯一，建议 "<分类>-<短名>"，只用小写字母、数字和连字符
 *   title     必填，卡片标题
 *   url       外部链接（与 file 二选一）
 *   file      站内文件路径，例如 "files/xxx.pdf"（与 url 二选一）
 *   category  必填，对应 categories[].id
 *   tags      可选，字符串数组，参与搜索
 *   note      可选，卡片上的补充说明
 *   icon      可选，自定义图标路径；不填则按域名自动匹配 data/icons.js
 *   added     可选，YYYY-MM-DD
 */
window.WHUPT_DATA = {
  updated: "2026-10-31",
  categories: [
    { id: "video", name: "视频与百科", eyebrow: "COLLECTION 01" },
    { id: "paper", name: "论文与文献", eyebrow: "COLLECTION 02" },
    { id: "app", name: "应用文章与常见问题", eyebrow: "COLLECTION 03" }
  ],
  resources: [
    /* @resources:start */
    {"id":"video-youtube-piezo","title":"陶瓷电容压电效应Youtube","url":"https://youtu.be/F2gX-R1k7MM","category":"video","tags":["压电效应","视频","声学噪声"],"added":"2026-10-31"},
    {"id":"wiki-piezo","title":"压电效应","url":"https://zh.wikipedia.org/wiki/%E5%A3%93%E9%9B%BB%E6%95%88%E6%87%89","category":"video","tags":["压电效应","基础概念"],"added":"2026-10-31"},
    {"id":"wiki-batio3","title":"钛酸钡","url":"https://zh.wikipedia.org/wiki/%E9%92%9B%E9%85%B8%E9%92%A1","category":"video","tags":["钛酸钡","材料","Class II"],"added":"2026-10-31"},
    {"id":"wiki-mlcc","title":"陶瓷电容","url":"https://zh.wikipedia.org/wiki/%E9%99%B6%E7%93%B7%E7%94%B5%E5%AE%B9","category":"video","tags":["陶瓷电容","MLCC","基础概念"],"added":"2026-10-31"},
    {"id":"wiki-electrostriction","title":"电致伸缩","url":"https://en.wikipedia.org/wiki/Electrostriction","category":"video","tags":["电致伸缩","基础概念"],"added":"2026-10-31"},
    {"id":"wiki-ferroelectricity","title":"铁电性","url":"https://zh.wikipedia.org/wiki/%E9%93%81%E7%94%B5%E6%80%A7","category":"video","tags":["铁电性","材料"],"added":"2026-10-31"},
    {"id":"wiki-hearing-range","title":"听觉范围","url":"https://en.wikipedia.org/wiki/Hearing_range","category":"video","tags":["听觉范围","声学","人耳"],"added":"2026-10-31"},
    {"id":"wiki-microphonics","title":"微音效应","url":"https://en.wikipedia.org/wiki/Microphonics","category":"video","tags":["微音效应","声学耦合"],"added":"2026-10-31"},
    {"id":"paper-prediction-mobile","title":"移动设备中“唱歌电容”声学噪声预测方法","url":"https://doi.org/10.1109/TEMC.2023.3280922","category":"paper","tags":["声学噪声","预测模型","移动设备"],"added":"2026-10-31"},
    {"id":"paper-review-singing","title":"“唱歌”多层陶瓷电容及其缓解方法——综述","url":"https://doi.org/10.3390/s22103869","category":"paper","tags":["综述","唱歌电容","缓解方法"],"added":"2026-10-31"},
    {"id":"paper-design-mitigation","title":"通过合理设计缓解MLCC声学噪声","url":"https://doi.org/10.1109/estc55720.2022.9939506","category":"paper","tags":["降噪设计","封装","MLCC"],"added":"2026-10-31"},
    {"id":"paper-measurement-pdn","title":"移动系统配电网络中多层陶瓷电容引起声学噪声的测量方法","url":"https://doi.org/10.1109/temc.2020.2993850","category":"paper","tags":["测量方法","PDN","声学噪声"],"added":"2026-10-31"},
    {"id":"paper-decoupling-layout","title":"考虑声学噪声的配电网络去耦电容布局设计指南","url":"https://doi.org/10.1109/emcsi38923.2020.9191476","category":"paper","tags":["去耦","布局","PDN"],"added":"2026-10-31"},
    {"id":"paper-simulation-characterization","title":"消费电子产品中“唱歌电容”的仿真与表征","url":"https://doi.org/10.1109/ISEMC.2019.8825286","category":"paper","tags":["仿真","表征","消费电子"],"added":"2026-10-31"},
    {"id":"paper-measurement-mobile","title":"移动设备上“唱歌”电容引起声学噪声的测量研究","url":"https://doi.org/10.1109/ISEMC.2019.8825220","category":"paper","tags":["测量方法","移动设备"],"added":"2026-10-31"},
    {"id":"paper-vibration-control","title":"用于振动抑制的多层陶瓷电容机电特性控制","url":"https://doi.org/10.1111/jace.15358","category":"paper","tags":["振动抑制","机电特性","材料"],"added":"2026-10-31"},
    {"id":"paper-ssd-noise","title":"多层陶瓷电容引起的固态硬盘高频噪声分析","url":"https://doi.org/10.1007/s00542-016-2845-z","category":"paper","tags":["固态硬盘","高频噪声","案例"],"added":"2026-10-31"},
    {"id":"paper-correlation","title":"多层陶瓷电容产生的声学噪声与振动相关性分析","url":"https://doi.org/10.1007/s00542-014-2209-5","category":"paper","tags":["相关性分析","振动","声学噪声"],"added":"2026-10-31"},
    {"id":"paper-piezo-ceramics","title":"压电陶瓷","url":"https://doi.org/10.1016/B978-0-12-379550-2.X5001-7","category":"paper","tags":["压电陶瓷","材料","专著"],"added":"2026-10-31"},
    {"id":"paper-energy-harvesting","title":"压电能量收集","url":"https://doi.org/10.1007/978-0-387-76464-1_1","category":"paper","tags":["压电能量收集","应用"],"added":"2026-10-31"},
    {"id":"app-samsung-classii","title":"减少II类MLCC振动带来的声学噪声影响","url":"https://www.electronicdesign.com/technologies/analog/article/21154968/samsung-reduce-the-acoustic-noise-effect-from-class-ii-mlcc-vibration","category":"app","tags":["Class II","降噪","厂商方案"],"added":"2026-10-31"},
    {"id":"app-ti-power","title":"如何降低电源应用中MLCC的声学噪声","url":"https://www.ti.com/lit/pdf/ssztb09","category":"app","tags":["电源设计","降噪","厂商方案"],"added":"2026-10-31"},
    {"id":"app-umd-piezo","title":"K5-02：压电晶体——可听","url":"https://lecdem.physics.umd.edu/k/k5/k5-02.html","category":"app","tags":["演示实验","压电晶体","教学"],"added":"2026-10-31"},
    {"id":"app-murata-faq","title":"陶瓷电容为何会产生声学噪声，这是否会影响可靠性？","url":"https://www.murata.com/en-global/support/faqs/capacitor/ceramiccapacitor/char/0020","category":"app","tags":["FAQ","可靠性","声学噪声"],"added":"2026-10-31"},
    {"id":"app-tdk-lead","title":"带浸渍径向引线MLCC各种解决方案指南","url":"https://product.tdk.com/en/techlibrary/solutionguide/lead-mlcc_pcb-noise-motor.html","category":"app","tags":["引线MLCC","解决方案","厂商方案"],"added":"2026-10-31"},
    {"id":"app-polytec-audio","title":"糟糕的“歌手”：唱歌电容如何影响消费电子产品的音频体验","url":"https://magazine.polytec.com/en/how-singing-capacitors-affect-the-audio-experience-in-consumer-electronics","category":"app","tags":["音频体验","消费电子","案例"],"added":"2026-10-31"}
    /* @resources:end */
  ]
};

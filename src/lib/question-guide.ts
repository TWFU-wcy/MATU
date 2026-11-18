export const SAMPLE_QUESTION = "一个网页通过 HTTP 请求读取订单列表，后端用 SQL 查数据库。订单一多，页面渲染就很慢。我该从哪里找到瓶颈？";

export const GUIDE_TOPICS = [
  {
    courseId: "networks",
    pattern: /\b(?:https?|api|dns|tcp|cdn|fetch)\b|网络|请求|接口|带宽|延迟/i,
    steps: [
      { title: "画出一次请求的路径", description: "从浏览器发出请求开始，标出等待服务端处理、下载响应和收到数据的先后顺序。" },
      { title: "区分等待和传输", description: "比较服务端开始响应前的等待时间与下载耗时，先确定慢在哪一段。" },
    ],
  },
  {
    courseId: "sql-foundations",
    pattern: /\b(?:sql|join|mysql|sqlite|postgresql|index)\b|数据库|查询|索引|事务|主键/i,
    steps: [
      { title: "写清需要查的数据", description: "列出查询的表、筛选条件和需要返回的字段，检查有没有读了用不到的数据。" },
      { title: "对比数据量变化", description: "保留相同的查询条件，对比少量和大量记录时的行为，再考虑分页或索引可以改变哪一步。" },
    ],
  },
  {
    courseId: "frontend",
    pattern: /\b(?:html|css|javascript|typescript|react|vue|dom|frontend)\b|前端|网页|页面渲染|浏览器渲染|组件|布局/i,
    steps: [
      { title: "区分收到数据和显示内容", description: "分别看响应何时到达、界面何时更新，判断问题发生在网络前后哪一侧。" },
      { title: "改变一个渲染条件", description: "用较小的数据集重试，观察是否随着列表项增加才开始卡顿。若是，再考虑减少同屏渲染的内容。" },
    ],
  },
  {
    courseId: "algorithms",
    pattern: /\b(?:leetcode|algorithm|heap|binary search)\b|数据结构|算法|数组|链表|哈希|递归|二分|排序|复杂度|动态规划/i,
    steps: [
      { title: "列出输入、输出和边界", description: "手写一组最小样例，再补一个容易出错的样例，明确解法应该返回什么。" },
      { title: "估算输入变大后要做多少次操作", description: "找出反复执行的步骤，再判断调整数据结构能否减少重复查找或遍历。" },
    ],
  },
  {
    courseId: "operating-systems",
    pattern: /\b(?:linux|thread|process|mutex|deadlock)\b|操作系统|进程|线程|锁竞争|并发|死锁|调度|虚拟内存/i,
    steps: [
      { title: "列出任务和共享资源", description: "写出哪些任务独立运行、哪些共享内存或其他资源，以及谁可能等待谁。" },
      { title: "画出一种执行顺序", description: "用时间线模拟任务交替运行，找出冲突、阻塞或资源无法释放的那一步。" },
    ],
  },
  {
    courseId: "python",
    pattern: /\b(?:python|pip|traceback|pandas)\b|脚本|字典|列表推导|异常处理/i,
    steps: [
      { title: "找到触发问题的最小输入", description: "先记下预期输出，再用一小段输入复现，观察实际值和类型在哪里发生变化。" },
      { title: "把问题缩小到一个函数", description: "把数据准备和处理分开，检查函数收到什么、返回什么，再逐步恢复原来的规模。" },
    ],
  },
] as const;

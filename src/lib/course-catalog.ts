import { SQL_TRACK_META } from "@/lib/mock-curriculum";

export const COURSE_GROUPS = ["计算机基础", "开发", "数据"] as const;

export type Course = {
  id: string;
  group: (typeof COURSE_GROUPS)[number];
  title: string;
  description: string;
  topics: readonly string[];
  keywords: string;
  lessonPath?: string;
};

export const COURSES: readonly Course[] = [
  {
    id: "sql-foundations",
    group: "数据",
    title: SQL_TRACK_META.title,
    description: "从表和主键出发，掌握查询、连接、聚合与事务。",
    topics: ["表与主键", "SELECT 与 WHERE", "JOIN 与事务"],
    keywords: "SQL SQLite PostgreSQL 数据库 表 查询 索引 数据建模",
    lessonPath: "/courses/sql-foundations",
  },
  {
    id: "algorithms",
    group: "计算机基础",
    title: "数据结构与算法",
    description: "从怎样存数据出发，学习选择结构、分析开销和推导解法。",
    topics: ["数组与链表", "哈希表", "排序与搜索", "时间复杂度"],
    keywords: "algorithm data structures leetcode tree heap 动态规划 二分 算法 数组",
  },
  {
    id: "networks",
    group: "计算机基础",
    title: "计算机网络",
    description: "跟踪一次网页请求，理解数据如何在客户端和服务端之间往返。",
    topics: ["HTTP 请求", "DNS 解析", "TCP 连接", "缓存与延迟"],
    keywords: "network networking http https tcp udp dns CDN api 网络 浏览器 请求 协议",
  },
  {
    id: "operating-systems",
    group: "计算机基础",
    title: "操作系统基础",
    description: "理解程序如何获得时间、内存和文件等系统资源。",
    topics: ["进程与线程", "并发与同步", "虚拟内存", "文件系统"],
    keywords: "os operating system linux 线程 进程 调度 并发 死锁 内存",
  },
  {
    id: "frontend",
    group: "开发",
    title: "Web 前端开发",
    description: "从页面结构到浏览器渲染，练习拆分界面与排查交互问题。",
    topics: ["HTML 与 CSS", "JavaScript 事件", "浏览器渲染", "列表性能"],
    keywords: "frontend web html css javascript typescript react vue DOM 事件 页面 渲染 前端",
  },
  {
    id: "python",
    group: "开发",
    title: "Python 编程基础",
    description: "用短程序练习表达数据、拆分任务和定位常见错误。",
    topics: ["变量与类型", "循环与函数", "字典与列表", "异常处理"],
    keywords: "python 编程 脚本 函数 字典 循环 traceback",
  },
];

# 如果 MVP

这是「如果」产品的本地可运行 MVP。当前版本聚焦完整体验闭环：

- 账号进入与本地多用户作用域
- 年龄阶段初始化与最小问卷
- 人生事件提取：事实、用户解释、系统推断分开保存
- 当前人生档案生成、校准和确认
- 输入一个“如果”
- 异步生成三条世界线
- 一个月、半年、一年结果展示
- 历史记录
- 数据导出、删除与审计日志

当前实现使用 Vue 3 + TypeScript + Vite + Pinia + Vue Router。AI、SSE 和数据库以浏览器本地模拟实现，方便先验证产品体验，后续可以替换为 Go API、真实 SSE 和 PostgreSQL。

## 启动

```bash
cd apps/web
npm install
npm run dev
```

然后打开终端输出的本地地址。

## 构建

```bash
cd apps/web
npm run build
```

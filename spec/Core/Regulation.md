# 开发约束（Regulation）

> 每条规则都是硬约束。AI 读了能直接遵守，不需要人类解释。

## 文档规范

- **先更新文档再改代码。** 设计变更（schema 修改、新 tool、类型变更）必须先更新 spec/，再写实现。
- **代码变更后更新关联文档。** 每次 commit 后检查 spec/ 是否需要同步。
- **每个文件 <= 150 行。** 超过则拆分。拆分后更新上级 Meta.md。
- **每个新文件夹必须有 Meta.md。**

## 代码规范

- **语言**: TypeScript (strict mode)
- **命名**: camelCase（变量/函数），PascalCase（类型/接口），UPPER_SNAKE_CASE（常量）
- **格式化**: Prettier（默认配置）+ ESLint
- **不允许 any 类型**，除非有明确注释说明原因

## 架构约束

- **MCP tools 是唯一对外接口。** 不暴露 HTTP/REST/CLI 查询。
- **Spec 是原子单元。** 所有 grouping（Feature）都是对 Specs 的聚合。
- **置信度是 0.0-1.0 浮点数。** 不用等级制。
- **SQLite 只存 JSON blob。** Spec/Feature 的 data 列存完整 JSON，其他列是索引。
- **不直接调用 LLM。** 本 server 只提供工具，Claude Code 做所有推理。

## Git 工作流

- **分支策略**: feature branch → PR → main
- **Commit message**: `type(scope): description`，type = feat/fix/docs/refactor/test

## 测试要求

- **Store 操作 → 必须有单元测试**（CRUD + batch + edge cases）
- **code-intel 模块 → 必须有 fixture 测试**（file-discovery, git-ops）
- **MCP tool → snapshot test 验证输出 JSON 结构**
- **整体 → 至少一个集成测试**（启动 server → 调 tool → 验证响应）

## 错误处理

- **Store 写入失败 → 事务回滚，返回 MCP error response**
- **文件读取失败 → 返回错误信息在 tool response 中，不 crash**
- **git 命令失败 → graceful degradation，返回空结果 + 错误提示**

---

_Origin: parent ShadowRepo Regulation.md distill，去掉了 pipeline/BullMQ/LLM 相关约束_

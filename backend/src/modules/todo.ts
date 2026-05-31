import { Router, Request, Response, Router as RouterType } from 'express'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'

export const todoRouter: RouterType = Router()

interface TodoItem {
  id: string
  title: string
  description: string
  status: 'todo' | 'in_progress' | 'done'
  priority: 'high' | 'medium' | 'low'
  due_date: string
  created_at: string
  updated_at: string
}

// In-memory store (for demo purposes)
const todos = new Map<string, TodoItem>()

// Seed some sample data
const seedData: TodoItem[] = [
  { id: uuidv4(), title: '完成项目需求文档', description: '整理产品需求，输出 PRD 文档', status: 'done', priority: 'high', due_date: '2026-05-25', created_at: new Date('2026-05-20').toISOString(), updated_at: new Date('2026-05-25').toISOString() },
  { id: uuidv4(), title: '设计系统配色方案', description: '确定主色调、辅助色和功能色', status: 'in_progress', priority: 'high', due_date: '2026-06-01', created_at: new Date('2026-05-22').toISOString(), updated_at: new Date('2026-05-28').toISOString() },
  { id: uuidv4(), title: '前端页面开发', description: '基于设计稿开发所有页面和组件', status: 'todo', priority: 'high', due_date: '2026-06-10', created_at: new Date('2026-05-23').toISOString(), updated_at: new Date('2026-05-23').toISOString() },
  { id: uuidv4(), title: '后端 API 开发', description: '实现 CRUD 接口和业务逻辑', status: 'todo', priority: 'medium', due_date: '2026-06-08', created_at: new Date('2026-05-24').toISOString(), updated_at: new Date('2026-05-24').toISOString() },
  { id: uuidv4(), title: '编写单元测试', description: '覆盖核心业务逻辑的测试用例', status: 'todo', priority: 'low', due_date: '2026-06-15', created_at: new Date('2026-05-25').toISOString(), updated_at: new Date('2026-05-25').toISOString() },
  { id: uuidv4(), title: '代码评审与重构', description: '审查代码质量，优化性能和可读性', status: 'in_progress', priority: 'medium', due_date: '2026-06-05', created_at: new Date('2026-05-26').toISOString(), updated_at: new Date('2026-05-29').toISOString() },
]
seedData.forEach(t => todos.set(t.id, t))

const todoSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(100),
  description: z.string().max(500).optional().default(''),
  status: z.enum(['todo', 'in_progress', 'done']).optional().default('todo'),
  priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  due_date: z.string().optional().default(''),
})

const updateSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  due_date: z.string().optional(),
})

// GET /api/todos — fetch all
todoRouter.get('/', async (_req: Request, res: Response) => {
  const list = Array.from(todos.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
  res.json({ data: list })
})

// POST /api/todos — create
todoRouter.post('/', async (req: Request, res: Response) => {
  const parsed = todoSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const now = new Date().toISOString()
  const todo: TodoItem = {
    id: uuidv4(),
    title: parsed.data.title,
    description: parsed.data.description ?? '',
    status: parsed.data.status,
    priority: parsed.data.priority,
    due_date: parsed.data.due_date ?? '',
    created_at: now,
    updated_at: now,
  }
  todos.set(todo.id, todo)
  res.status(201).json({ data: todo })
})

// PUT /api/todos/:id — update
todoRouter.put('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const id = req.params.id
  const existing = todos.get(id)
  if (!existing) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const updated: TodoItem = {
    id: existing.id,
    title: parsed.data.title ?? existing.title,
    description: parsed.data.description ?? existing.description,
    status: parsed.data.status ?? existing.status,
    priority: parsed.data.priority ?? existing.priority,
    due_date: parsed.data.due_date ?? existing.due_date,
    created_at: existing.created_at,
    updated_at: new Date().toISOString(),
  }
  todos.set(id, updated)
  res.json({ data: updated })
})

// DELETE /api/todos/:id — delete
todoRouter.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const id = req.params.id
  const existing = todos.get(id)
  if (!existing) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  todos.delete(id)
  res.json({ data: { id } })
})

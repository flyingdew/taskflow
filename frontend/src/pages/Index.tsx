import { useState, useMemo } from 'react';
import { useTodos, useCreateTodo, useUpdateTodo, useDeleteTodo } from '@/hooks/use-todos';
import type { Todo, TodoStatus, TodoPriority, CreateTodoInput, UpdateTodoInput } from '@/types/todo';
import { STATUS_LABELS, PRIORITY_LABELS, STATUS_ORDER } from '@/types/todo';
import { FadeIn, Stagger, HoverLift } from '@/components/MotionPrimitives';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Search, Plus, GripVertical, Calendar, Pencil, Trash2, CheckCircle2, Circle, Clock } from 'lucide-react';

const STATUS_ICONS: Record<TodoStatus, typeof Circle> = {
  todo: Circle,
  in_progress: Clock,
  done: CheckCircle2,
};

const PRIORITY_COLORS: Record<TodoPriority, string> = {
  high: 'bg-destructive text-destructive-foreground',
  medium: 'bg-warning text-warning-foreground',
  low: 'bg-info text-info-foreground',
};

const STATUS_COLORS: Record<TodoStatus, string> = {
  todo: 'bg-muted text-muted-foreground',
  in_progress: 'bg-info text-info-foreground',
  done: 'bg-success text-success-foreground',
};

export default function Index() {
  const { data: todos = [], isLoading } = useTodos();
  const createTodo = useCreateTodo();
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();

  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TodoPriority | 'all'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TodoStatus | null>(null);

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPriority, setFormPriority] = useState<TodoPriority>('medium');
  const [formDueDate, setFormDueDate] = useState('');

  const filteredTodos = useMemo(() => {
    return todos.filter((t) => {
      const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [todos, searchQuery, priorityFilter]);

  const todosByStatus = useMemo(() => {
    const grouped: Record<TodoStatus, Todo[]> = { todo: [], in_progress: [], done: [] };
    filteredTodos.forEach((t) => grouped[t.status].push(t));
    return grouped;
  }, [filteredTodos]);

  const stats = useMemo(() => {
    const total = todos.length;
    const done = todos.filter((t) => t.status === 'done').length;
    const inProgress = todos.filter((t) => t.status === 'in_progress').length;
    const todo = todos.filter((t) => t.status === 'todo').length;
    return { total, done, inProgress, todo };
  }, [todos]);

  function openCreate() {
    setEditingTodo(null);
    setFormTitle('');
    setFormDesc('');
    setFormPriority('medium');
    setFormDueDate('');
    setDialogOpen(true);
  }

  function openEdit(todo: Todo) {
    setEditingTodo(todo);
    setFormTitle(todo.title);
    setFormDesc(todo.description || '');
    setFormPriority(todo.priority);
    setFormDueDate(todo.due_date || '');
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!formTitle.trim()) return;
    if (editingTodo) {
      updateTodo.mutate({
        id: editingTodo.id,
        title: formTitle,
        description: formDesc,
        priority: formPriority,
        due_date: formDueDate,
        status: editingTodo.status,
      });
    } else {
      createTodo.mutate({
        title: formTitle,
        description: formDesc,
        priority: formPriority,
        due_date: formDueDate,
      });
    }
    setDialogOpen(false);
  }

  function handleDragStart(id: string) {
    setDraggedId(id);
  }

  function handleDragOver(e: React.DragEvent, status: TodoStatus) {
    e.preventDefault();
    setDragOverStatus(status);
  }

  function handleDragLeave() {
    setDragOverStatus(null);
  }

  function handleDrop(status: TodoStatus) {
    if (draggedId) {
      const todo = todos.find((t) => t.id === draggedId);
      if (todo && todo.status !== status) {
        updateTodo.mutate({ id: draggedId, status });
      }
    }
    setDraggedId(null);
    setDragOverStatus(null);
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center" style={{ gap: 'var(--spacing-md)' }}>
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header
        className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm"
        style={{ padding: 'var(--spacing-md) var(--spacing-xl)' }}
      >
        <div className="container flex items-center justify-between" style={{ gap: 'var(--spacing-md)' }}>
          <FadeIn variants={{ hidden: { opacity: 0, x: -20 }, visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } } }}>
            <div className="flex items-center" style={{ gap: 'var(--spacing-sm)' }}>
              <div
                className="flex items-center justify-center rounded-lg bg-primary"
                style={{ width: '2rem', height: '2rem' }}
              >
                <CheckCircle2 className="h-4 w-4 text-primary-foreground" />
              </div>
              <h1
                className="font-bold text-foreground"
                style={{ fontSize: 'var(--font-size-title)' }}
              >
                TaskFlow
              </h1>
            </div>
          </FadeIn>

          <Button onClick={openCreate} className="cursor-pointer" style={{ gap: 'var(--spacing-xs)' }}>
            <Plus className="h-4 w-4" />
            新建任务
          </Button>
        </div>
      </header>

      <main className="container" style={{ padding: 'var(--spacing-xl) var(--spacing-md)' }}>
        {/* Stats */}
        <FadeIn delay={0.1}>
          <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-xl)' }}>
            {[
              { label: '全部任务', value: stats.total, color: 'text-foreground' },
              { label: '待办', value: stats.todo, color: 'text-muted-foreground' },
              { label: '进行中', value: stats.inProgress, color: 'text-info' },
              { label: '已完成', value: stats.done, color: 'text-success' },
            ].map((s) => (
              <Card key={s.label}>
                <CardContent style={{ padding: 'var(--spacing-md)' }}>
                  <p className="text-muted-foreground" style={{ fontSize: 'var(--font-size-small)' }}>{s.label}</p>
                  <p className={`font-bold ${s.color}`} style={{ fontSize: 'var(--font-size-headline)' }}>{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </FadeIn>

        {/* Filters */}
        <FadeIn delay={0.2}>
          <div className="flex flex-wrap items-center" style={{ gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-xl)' }}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="搜索任务..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as TodoPriority | 'all')}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="优先级" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部优先级</SelectItem>
                <SelectItem value="high">高优先级</SelectItem>
                <SelectItem value="medium">中优先级</SelectItem>
                <SelectItem value="low">低优先级</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </FadeIn>

        {/* Kanban Board */}
        <Stagger stagger={0.15} delay={0.3} className="grid grid-cols-1 md:grid-cols-3" style={{ gap: 'var(--spacing-lg)' }}>
          {STATUS_ORDER.map((status) => {
            const StatusIcon = STATUS_ICONS[status];
            const columnTodos = todosByStatus[status];
            const isOver = dragOverStatus === status;

            return (
              <FadeIn key={status}>
                <div
                  className={`rounded-xl border-2 transition-colors ${
                    isOver ? 'border-primary bg-primary/5' : 'border-border bg-muted/30'
                  }`}
                  style={{ padding: 'var(--spacing-md)', minHeight: '400px' }}
                  onDragOver={(e) => handleDragOver(e, status)}
                  onDragLeave={handleDragLeave}
                  onDrop={() => handleDrop(status)}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between" style={{ marginBottom: 'var(--spacing-md)' }}>
                    <div className="flex items-center" style={{ gap: 'var(--spacing-xs)' }}>
                      <StatusIcon className="h-4 w-4 text-muted-foreground" />
                      <h2 className="font-semibold" style={{ fontSize: 'var(--font-size-label)' }}>
                        {STATUS_LABELS[status]}
                      </h2>
                      <Badge variant="secondary" className="text-xs">{columnTodos.length}</Badge>
                    </div>
                  </div>

                  {/* Cards */}
                  <div style={{ gap: 'var(--spacing-sm)' }} className="flex flex-col">
                    {columnTodos.length === 0 && (
                      <div
                        className="flex items-center justify-center rounded-lg border-2 border-dashed border-border/50 text-muted-foreground"
                        style={{ padding: 'var(--spacing-2xl)', fontSize: 'var(--font-size-small)' }}
                      >
                        拖拽任务到此处
                      </div>
                    )}
                    {columnTodos.map((todo) => (
                      <HoverLift key={todo.id}>
                        <Card
                          draggable
                          onDragStart={() => handleDragStart(todo.id)}
                          className="cursor-grab active:cursor-grabbing transition-shadow hover:shadow-md"
                        >
                          <CardContent style={{ padding: 'var(--spacing-sm)' }}>
                            <div className="flex items-start justify-between" style={{ gap: 'var(--spacing-xs)' }}>
                              <div className="flex items-start flex-1" style={{ gap: 'var(--spacing-xs)' }}>
                                <GripVertical className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/50" />
                                <div className="flex-1 min-w-0">
                                  <p
                                    className={`font-medium ${todo.status === 'done' ? 'line-through text-muted-foreground' : 'text-foreground'}`}
                                    style={{ fontSize: 'var(--font-size-label)' }}
                                  >
                                    {todo.title}
                                  </p>
                                  {todo.description && (
                                    <p className="mt-1 text-muted-foreground line-clamp-2" style={{ fontSize: 'var(--font-size-small)' }}>
                                      {todo.description}
                                    </p>
                                  )}
                                  <div className="mt-2 flex flex-wrap items-center" style={{ gap: 'var(--spacing-xs)' }}>
                                    <Badge className={`${PRIORITY_COLORS[todo.priority]} text-xs`}>
                                      {PRIORITY_LABELS[todo.priority]}
                                    </Badge>
                                    {todo.due_date && (
                                      <span className="flex items-center text-muted-foreground" style={{ fontSize: 'var(--font-size-small)', gap: '2px' }}>
                                        <Calendar className="h-3 w-3" />
                                        {formatDate(todo.due_date)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex shrink-0" style={{ gap: '2px' }}>
                                <Button variant="ghost" size="icon" className="h-7 w-7 cursor-pointer" onClick={() => openEdit(todo)}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 cursor-pointer text-destructive hover:text-destructive" onClick={() => setDeleteId(todo.id)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </HoverLift>
                    ))}
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </Stagger>
      </main>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle style={{ fontSize: 'var(--font-size-title)' }}>
              {editingTodo ? '编辑任务' : '新建任务'}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col" style={{ gap: 'var(--spacing-md)' }}>
            <div>
              <label className="mb-1.5 block font-medium text-foreground" style={{ fontSize: 'var(--font-size-label)' }}>标题</label>
              <Input
                placeholder="输入任务标题"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block font-medium text-foreground" style={{ fontSize: 'var(--font-size-label)' }}>描述</label>
              <Textarea
                placeholder="输入任务描述（可选）"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2" style={{ gap: 'var(--spacing-md)' }}>
              <div>
                <label className="mb-1.5 block font-medium text-foreground" style={{ fontSize: 'var(--font-size-label)' }}>优先级</label>
                <Select value={formPriority} onValueChange={(v) => setFormPriority(v as TodoPriority)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">高</SelectItem>
                    <SelectItem value="medium">中</SelectItem>
                    <SelectItem value="low">低</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block font-medium text-foreground" style={{ fontSize: 'var(--font-size-label)' }}>截止日期</label>
                <Input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                />
              </div>
            </div>
            {editingTodo && (
              <div>
                <label className="mb-1.5 block font-medium text-foreground" style={{ fontSize: 'var(--font-size-label)' }}>状态</label>
                <Select value={editingTodo.status} onValueChange={(v) => {
                  setEditingTodo({ ...editingTodo, status: v as TodoStatus });
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">待办</SelectItem>
                    <SelectItem value="in_progress">进行中</SelectItem>
                    <SelectItem value="done">已完成</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter style={{ gap: 'var(--spacing-xs)' }}>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="cursor-pointer">取消</Button>
            <Button onClick={handleSubmit} disabled={!formTitle.trim()} className="cursor-pointer">
              {editingTodo ? '保存' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>确定要删除这个任务吗？此操作不可撤销。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">取消</AlertDialogCancel>
            <AlertDialogAction
              className="cursor-pointer bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteId) {
                  deleteTodo.mutate(deleteId);
                  setDeleteId(null);
                }
              }}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

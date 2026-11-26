import React, { useState, useMemo } from 'react';
import { AppState, TodoItem, TodoList as TodoListType } from '../types';
import { arHelper, type LangCode } from '../i18n';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icons';
import { scheduleTodoReminder, cancelTodoReminder } from '../utils/todoReminders';
import AppBlocker from '../plugins/AppBlocker';

interface ThemeTokens { ink: string; inkSub: string; chipBg: string; chipBorder: string; borderCol: string; }
interface Props {
  state: AppState;
  onChangeState: (update: Partial<AppState>) => void;
  tk: ThemeTokens;
  dark: boolean;
  onOpenBgPicker: () => void;
  onBack?: () => void;
}

const PRIORITIES = [
  { id: 'low',    labelEn: 'Low',    labelAr: 'منخفض', col: '#1D9E75' },
  { id: 'medium', labelEn: 'Medium', labelAr: 'متوسط', col: '#FAC775' },
  { id: 'high',   labelEn: 'High',   labelAr: 'عالي',  col: '#E24B4A' },
] as const;
const prioCol  = (p: string) => PRIORITIES.find(x => x.id === p)?.col || '#FAC775';
const prioRank = (p: string) => (p === 'high' ? 0 : p === 'medium' ? 1 : 2);

const RECURRING = [
  { id: 'none',   labelEn: 'One-time', labelAr: 'مرة واحدة' },
  { id: 'daily',  labelEn: 'Daily',    labelAr: 'يومي' },
  { id: 'weekly', labelEn: 'Weekly',   labelAr: 'أسبوعي' },
] as const;

const SOUND_OPTIONS = [
  { id: '',                labelEn: 'Default',           labelAr: 'افتراضي' },
  { id: 'weight_of_truth', labelEn: 'Weight of Truth',   labelAr: 'ثقل الحقيقة' },
  { id: 'truth_2am',       labelEn: '2 AM Truth',        labelAr: 'حقيقة الثانية' },
  { id: 'the_room',        labelEn: "The Room You're In",labelAr: 'الغرفة' },
  { id: 'quiet_power',     labelEn: '5 AM Quiet Power',  labelAr: 'قوة الفجر' },
];

const HABIT_PRESETS = [
  { emoji: '💧', text: 'Drink water, stay healthy', textAr: 'اشرب الماء، ابقَ بصحة جيدة' },
  { emoji: '📚', text: 'Study', textAr: 'ادرس' },
  { emoji: '🌙', text: 'Go to bed early', textAr: 'نَم مبكراً' },
  { emoji: '📖', text: 'Read', textAr: 'اقرأ' },
  { emoji: '🏃', text: 'Exercise', textAr: 'تمرّن' },
];

const DEFAULT_REWARD = 5;
const ymd = (d = new Date()) => {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};

export const TodoList: React.FC<Props> = ({ state, onChangeState, tk, dark, onOpenBgPicker, onBack }) => {
  const lang = ((state as any).language || 'en') as LangCode;
  const A = arHelper(lang);

  const todos = state.todos || [];
  const lists: TodoListType[] = state.todoLists && state.todoLists.length
    ? state.todoLists : [{ id: 'general', name: 'General', emoji: '📋' }];

  const [activeList, setActiveList] = useState<string>('all');
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [sort, setSort]     = useState<'manual' | 'priority' | 'due'>('manual');
  const [search, setSearch] = useState('');
  const [quick, setQuick]   = useState('');
  const [quickPriority, setQuickPriority] = useState<'low'|'medium'|'high'>('medium');
  const [quickFocused, setQuickFocused]   = useState(false);
  const [editing, setEditing] = useState<TodoItem | null>(null);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [showAddList, setShowAddList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListEmoji, setNewListEmoji] = useState('📋');
  const [statsFor, setStatsFor] = useState<TodoItem | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);
  // Search and sort are now tucked behind icons so the default view is just
  // your lists and your tasks — no wall of filter chips before you can read them.
  const [showSearch, setShowSearch] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showListMenu, setShowListMenu] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const cardBg = dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)';
  const inputBg = dark ? 'rgba(0,0,0,0.30)' : 'rgba(255,255,255,0.85)';

  const commit = (next: TodoItem[], extra?: Partial<AppState>) => onChangeState({ todos: next, ...extra });
  const patch = (id: number, p: Partial<TodoItem>) =>
    commit((state.todos || []).map(x => x.id === id ? { ...x, ...p } : x));

  const blankTodo = (): TodoItem => ({
    id: Date.now() + Math.floor(Math.random() * 999), text: '', done: false,
    listId: activeList === 'all' ? (lists[0]?.id || 'general') : activeList,
    priority: 'medium', order: todos.reduce((m, t) => Math.max(m, t.order), 0) + 1,
    recurring: 'none', createdAt: new Date().toISOString(), completedDates: [],
  });

  // ── Derived list ──────────────────────────────────────────────────────
  const visible = useMemo(() => {
    let arr = activeList === 'all' ? [...todos] : todos.filter(t => t.listId === activeList);
    if (filter === 'active') arr = arr.filter(t => !t.done);
    if (filter === 'done')   arr = arr.filter(t => t.done);
    const q = search.trim().toLowerCase();
    if (q) arr = arr.filter(t => t.text.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q));
    arr.sort((a, b) => {
      if (sort === 'priority') return prioRank(a.priority) - prioRank(b.priority) || a.order - b.order;
      if (sort === 'due') {
        const ad = a.dueAt ? new Date(a.dueAt).getTime() : Infinity;
        const bd = b.dueAt ? new Date(b.dueAt).getTime() : Infinity;
        return ad - bd || a.order - b.order;
      }
      return a.order - b.order;
    });
    return arr.sort((a, b) => Number(a.done) - Number(b.done));
  }, [todos, activeList, filter, search, sort]);

  // ── Section grouping (only in manual sort + no search + filter=all) ──────
  const useSections = sort === 'manual' && !search.trim() && filter === 'all';
  const sections = useMemo(() => {
    if (!useSections) return null;
    const todayStr = ymd();
    const overdue: TodoItem[] = [], today: TodoItem[] = [], upcoming: TodoItem[] = [];
    const someday: TodoItem[] = [], completed: TodoItem[] = [];
    for (const t of visible) {
      if (t.done) { completed.push(t); continue; }
      if (!t.dueAt) {
        if (t.recurring && t.recurring !== 'none') today.push(t); else someday.push(t);
      } else {
        const ds = t.dueAt.slice(0,10);
        if (ds < todayStr) overdue.push(t);
        else if (ds === todayStr) today.push(t);
        else upcoming.push(t);
      }
    }
    return [
      { label: A('متأخر','Overdue'), accent: '#E24B4A', items: overdue },
      { label: A('اليوم','Today'),   accent: '#1D9E75', items: today },
      { label: A('قادم','Upcoming'), accent: '#8B5CF6', items: upcoming },
      { label: A('يوماً ما','Someday'),accent:'#FAC775', items: someday },
      { label: A('مكتمل','Completed'),accent:'rgba(255,255,255,0.3)', items: showCompleted ? completed : [], badge: completed.length },
    ].filter(s => s.items.length > 0 || (s.badge && s.badge > 0));
  }, [visible, useSections, showCompleted, A]);

  const scopeTodos = activeList === 'all' ? todos : todos.filter(t => t.listId === activeList);
  const activeCount = scopeTodos.filter(t => !t.done).length;
  const doneToday = scopeTodos.filter(t => t.done && t.completedAt && ymd(new Date(t.completedAt)) === ymd()).length;
  const totalForBar = activeCount + doneToday;
  const pct = totalForBar > 0 ? Math.round((doneToday / totalForBar) * 100) : 0;

  // ── Actions ───────────────────────────────────────────────────────────
  const addQuick = (text?: string, opts?: Partial<TodoItem>) => {
    const val = (text ?? quick).trim();
    if (!val) return;
    const maxOrder = todos.reduce((m, t) => Math.max(m, t.order), 0);
    const item: TodoItem = {
      id: Date.now() + Math.floor(Math.random() * 999), text: val, done: false,
      listId: activeList === 'all' ? (lists[0]?.id || 'general') : activeList,
      priority: 'medium', order: maxOrder + 1, recurring: 'none',
      createdAt: new Date().toISOString(), completedDates: [],
      ...opts,
    };
    commit([...todos, item]);
    if (!text) setQuick('');
  };

  const toggleDone = (t: TodoItem) => {
    const nowDone = !t.done;
    const today = ymd();
    const dates = new Set(t.completedDates || []);
    if (nowDone) dates.add(today); else dates.delete(today);
    const updated: TodoItem = {
      ...t, done: nowDone,
      completedAt: nowDone ? new Date().toISOString() : undefined,
      completedDates: Array.from(dates).sort(),
      streak: t.recurring && t.recurring !== 'none'
        ? (nowDone ? (t.streak || 0) + 1 : Math.max(0, (t.streak || 0) - 1))
        : t.streak,
    };
    if (nowDone) { cancelTodoReminder(t); }
    else { scheduleTodoReminder(updated).then(id => { if (id) patch(updated.id, { reminderNotifId: id }); }); }
    commit(todos.map(x => x.id === t.id ? updated : x));
    if (statsFor && statsFor.id === t.id) setStatsFor(updated);
  };

  const remove = (id: number) => {
    const t = todos.find(x => x.id === id);
    if (t) cancelTodoReminder(t);
    commit(todos.filter(x => x.id !== id));
    setConfirmDel(null);
  };

  const reorder = (id: number, dir: -1 | 1) => {
    const arr = scopeTodos.filter(t => !t.done).sort((a, b) => a.order - b.order);
    const idx = arr.findIndex(t => t.id === id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= arr.length) return;
    const a = arr[idx], b = arr[j];
    commit(todos.map(t => t.id === a.id ? { ...t, order: b.order } : t.id === b.id ? { ...t, order: a.order } : t));
  };

  const saveEdit = async (item: TodoItem) => {
    const notifId = await scheduleTodoReminder(item);
    const finalItem = { ...item, reminderNotifId: notifId };
    const exists = todos.some(t => t.id === item.id);
    commit(exists ? todos.map(t => t.id === item.id ? finalItem : t) : [...todos, finalItem]);
    setEditing(null);
  };

  const addList = () => {
    const name = newListName.trim();
    if (!name) return;
    const id = 'list_' + Date.now();
    onChangeState({ todoLists: [...lists, { id, name, emoji: newListEmoji }] });
    setActiveList(id);
    setNewListName('');
    setNewListEmoji('📋');
    setShowAddList(false);
  };

  // ── Render helpers ────────────────────────────────────────────────────
  const chip = (label: string, active: boolean, onClick: () => void, col?: string) => (
    <button onClick={onClick}
      className="px-3 py-1.5 rounded-full text-[12px] font-black cursor-pointer active:scale-95 transition-all whitespace-nowrap flex-shrink-0"
      style={{ background: active ? (col || '#8B5CF6') : tk.chipBg, color: active ? '#0a0a0a' : tk.inkSub, border: `1px solid ${active ? (col || '#8B5CF6') : tk.chipBorder}` }}>
      {label}
    </button>
  );

  const dueLabel = (iso?: string) => {
    if (!iso) return null;
    const d = new Date(iso);
    return { s: d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), overdue: d.getTime() < Date.now() };
  };

  // ── Stats page ────────────────────────────────────────────────────────
  if (statsFor) {
    return <TodoStats item={statsFor} A={A} lang={lang} tk={tk} dark={dark} onBack={() => setStatsFor(null)} />;
  }

  const activeListName = activeList === 'all'
    ? A('كل القوائم', 'All Lists')
    : (() => { const l = lists.find(x => x.id === activeList); return l ? `${l.emoji || '📋'} ${l.name}` : A('كل القوائم', 'All Lists'); })();

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      {/* Header — centered title, back left, search top-right */}
      <div className="flex items-center gap-2 px-3 py-3 border-b border-white/8 flex-shrink-0">
        <button onClick={() => onBack?.()} aria-label={A('رجوع','Back')}
          className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0"
          style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
          <Icon name="arrow-left" sz={20} col={tk.ink} />
        </button>
        <h2 className="flex-1 text-center font-extrabold text-lg leading-none truncate" style={{ color: tk.ink }}>
          📋 {A('قائمة المهام', 'To-Do List')}
        </h2>
        <button onClick={() => { setShowSearch(v => !v); if (showSearch) setSearch(''); }} aria-label={A('بحث','Search')}
          className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-90 flex-shrink-0 text-[15px]"
          style={{ background: showSearch ? '#8B5CF6' : tk.chipBg, border: `1px solid ${showSearch ? '#8B5CF6' : tk.chipBorder}`, color: showSearch ? '#fff' : tk.inkSub }}>🔍</button>
      </div>

      {/* One line: list selector | All / Active / Done ........ sort */}
      <div className="flex items-center gap-1.5 px-3 pt-2 pb-2">
        {/* List selector dropdown */}
        <div className="relative flex-shrink-0">
          <button onClick={() => setShowListMenu(v => !v)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[12px] font-black cursor-pointer active:scale-95 max-w-[104px]"
            style={{ background: activeList !== 'all' ? '#8B5CF6' : tk.chipBg, color: activeList !== 'all' ? '#fff' : tk.ink, border: `1px solid ${activeList !== 'all' ? '#8B5CF6' : tk.chipBorder}` }}>
            <span className="truncate">{activeListName}</span>
            <span className="text-[12px] opacity-70">▾</span>
          </button>
          {showListMenu && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowListMenu(false)} />
              <div className="absolute left-0 top-10 z-30 rounded-xl overflow-hidden min-w-[180px] max-h-[280px] overflow-y-auto shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
                style={{ background: dark ? '#161620' : '#fff', border: `1px solid ${tk.chipBorder}` }}>
                <button onClick={() => { setActiveList('all'); setShowListMenu(false); }}
                  className="w-full px-3.5 py-2.5 text-left text-[12px] font-bold cursor-pointer active:opacity-70 flex items-center justify-between"
                  style={{ color: activeList === 'all' ? '#8B5CF6' : tk.ink }}>
                  {A('كل القوائم', 'All Lists')}{activeList === 'all' && <span>✓</span>}
                </button>
                {lists.map(l => (
                  <button key={l.id} onClick={() => { setActiveList(l.id); setShowListMenu(false); }}
                    className="w-full px-3.5 py-2.5 text-left text-[12px] font-bold cursor-pointer active:opacity-70 flex items-center justify-between"
                    style={{ color: l.id === activeList ? '#8B5CF6' : tk.ink }}>
                    <span className="truncate">{l.emoji || '📋'} {l.name}</span>{l.id === activeList && <span>✓</span>}
                  </button>
                ))}
                <button onClick={() => { setShowListMenu(false); setShowAddList(true); }}
                  className="w-full px-3.5 py-2.5 text-left text-[12px] font-black cursor-pointer active:opacity-70 border-t"
                  style={{ color: tk.inkSub, borderColor: tk.chipBorder }}>
                  ＋ {A('قائمة جديدة', 'New list')}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Divider between the list selector and the status filters */}
        <div className="w-px h-5 flex-shrink-0" style={{ background: tk.chipBorder }} />

        {/* Status filters */}
        {chip(A('الكل', 'All'),   filter === 'all',    () => setFilter('all'))}
        {chip(A('نشط', 'Active'), filter === 'active', () => setFilter('active'))}
        {chip(A('مكتمل', 'Done'), filter === 'done',   () => setFilter('done'))}

        <div className="flex-1" />

        {/* Sort */}
        <div className="relative flex-shrink-0">
          <button onClick={() => setShowSortMenu(v => !v)} aria-label={A('ترتيب','Sort')}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 text-[13px]"
            style={{ background: sort !== 'manual' ? '#8B5CF6' : tk.chipBg, border: `1px solid ${sort !== 'manual' ? '#8B5CF6' : tk.chipBorder}`, color: sort !== 'manual' ? '#fff' : tk.inkSub }}>⇅</button>
          {showSortMenu && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowSortMenu(false)} />
              <div className="absolute right-0 top-9 z-30 rounded-xl overflow-hidden min-w-[130px] shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
                style={{ background: dark ? '#161620' : '#fff', border: `1px solid ${tk.chipBorder}` }}>
                {([['manual', A('يدوي', 'Manual')], ['priority', A('أولوية', 'Priority')], ['due', A('موعد', 'Due date')]] as const).map(([id, lbl]) => (
                  <button key={id} onClick={() => { setSort(id); setShowSortMenu(false); }}
                    className="w-full px-3.5 py-2.5 text-left text-[12px] font-bold cursor-pointer active:opacity-70 flex items-center justify-between"
                    style={{ color: sort === id ? '#8B5CF6' : tk.ink }}>
                    {lbl}{sort === id && <span>✓</span>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {totalForBar > 0 && (
        <div className="px-3 pb-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[12px] font-black uppercase tracking-wider" style={{ color: tk.inkSub }}>{A('تقدم اليوم', "Today's progress")}</span>
            <span className="text-[12px] font-black" style={{ color: '#1D9E75' }}>{doneToday}/{totalForBar} · {pct}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: tk.chipBg }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: '#1D9E75' }} />
          </div>
        </div>
      )}

      {/* Search — only when the icon is toggled on */}
      {showSearch && (
        <div className="px-3 pb-2">
          <input value={search} onChange={e => setSearch(e.target.value)} autoFocus
            placeholder={A('بحث...', 'Search…')}
            className="w-full px-3.5 py-2 rounded-xl text-[13px] outline-none"
            style={{ background: inputBg, color: tk.ink, border: `1px solid ${tk.chipBorder}` }} />
        </div>
      )}

      {/* Task list */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-28 flex flex-col gap-1.5">
        {visible.length === 0 && (
          <div className="flex flex-col items-center pt-6 gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xl emoji-float">✅</span>
              <span className="text-[13px] font-black" style={{ color: tk.inkSub }}>{A('لا توجد مهام', 'No tasks yet')}</span>
            </div>
            <div className="w-full rounded-2xl overflow-hidden" style={{ background: cardBg, border: `1px solid ${tk.chipBorder}` }}>
              {/* Collapsed by default so the empty state stays compact — tap to reveal. */}
              <button onClick={() => setShowPresets(v => !v)}
                className="w-full flex items-center gap-2 p-4 cursor-pointer active:opacity-80 text-left">
                <span className="text-lg">💡</span>
                <span className="flex-1 text-sm font-black" style={{ color: tk.ink }}>{A('ابدأ ببعض العادات الجيدة؟', 'Start with some good habits?')}</span>
                <span className="text-xs" style={{ color: tk.inkSub }}>{showPresets ? '▲' : '▼'}</span>
              </button>
              {showPresets && (
                <div className="flex flex-col gap-2 px-4 pb-4">
                  {HABIT_PRESETS.map(h => (
                    <button key={h.text} onClick={() => setEditing({ ...blankTodo(), text: lang === 'ar' ? h.textAr : h.text, recurring: 'daily' })}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer active:scale-[0.98] transition-all text-left"
                      style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
                      <span className="text-xl flex-shrink-0">{h.emoji}</span>
                      <span className="flex-1 min-w-0 text-[13px] font-bold" style={{ color: tk.ink }}>{lang === 'ar' ? h.textAr : h.text}</span>
                      <span className="text-xs" style={{ color: tk.inkSub }}>›</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section-grouped view */}
        {useSections && sections && sections.map(sec => (
          <div key={sec.label}>
            {/* Section header — show collapse toggle for Completed */}
            {sec.badge !== undefined ? (
              <button onClick={() => setShowCompleted(v => !v)}
                className="w-full flex items-center gap-2 px-1 py-2 cursor-pointer"
                style={{ color: sec.accent }}>
                <span className="text-[12px] font-black uppercase tracking-widest">{sec.label}</span>
                <span className="text-[12px] font-bold px-1.5 py-0.5 rounded-md" style={{ background: 'rgba(255,255,255,0.07)' }}>{sec.badge}</span>
                <span className="text-[12px] ml-auto" style={{ color: tk.inkSub }}>{showCompleted ? '▴' : '▾'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 px-1 pt-2 pb-1.5">
                <span className="text-[12px] font-black uppercase tracking-widest" style={{ color: sec.accent }}>{sec.label}</span>
                <div className="flex-1 h-px" style={{ background: `${sec.accent}30` }}/>
              </div>
            )}
            {sec.items.map(t => <TaskCard key={t.id} t={t} tk={tk} dark={dark} sort={sort} filter={filter} search={search} A={A} cardBg={cardBg} prioCol={prioCol} dueLabel={dueLabel} toggleDone={toggleDone} setEditing={setEditing} setStatsFor={setStatsFor} reorder={reorder} setConfirmDel={setConfirmDel}/>)}
          </div>
        ))}

        {/* Flat view (search, filter, or non-manual sort) */}
        {!useSections && visible.map(t => (
          <TaskCard key={t.id} t={t} tk={tk} dark={dark} sort={sort} filter={filter} search={search} A={A} cardBg={cardBg} prioCol={prioCol} dueLabel={dueLabel} toggleDone={toggleDone} setEditing={setEditing} setStatsFor={setStatsFor} reorder={reorder} setConfirmDel={setConfirmDel}/>
        ))}
      </div>

      {/* FAB — opens full task editor. Animated + blinking to draw the eye. */}
      <div className="absolute bottom-24 right-5 z-30 w-16 h-16">
        <span className="absolute inset-0 rounded-full bg-[#8B5CF6] opacity-70 animate-ping" style={{ animationDuration: '1.6s' }} />
        <span className="absolute -inset-1 rounded-full bg-[#8B5CF6] opacity-25 blur-md animate-pulse" />
        <button
          onClick={() => setEditing(blankTodo())}
          aria-label={A('مهمة جديدة','New task')}
          className="relative w-16 h-16 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          style={{ background: 'linear-gradient(135deg,#8B5CF6,#6D4FC0)', boxShadow: '0 8px 30px rgba(139,92,246,0.65)' }}>
          <span className="text-white font-black leading-none" style={{ fontSize: 32, marginTop: -2 }}>+</span>
        </button>
      </div>

      {showAddList && (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6" onClick={() => setShowAddList(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-[300px] rounded-3xl p-5 flex flex-col gap-3 bg-[#0d0d0d] border border-white/10">
            <h3 className="font-black text-base text-white text-center">{A('قائمة جديدة', 'New list')}</h3>
            {/* Emoji picker row */}
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              {['📋','🗂️','💼','🌟','🛍️','❤️','🎯','🏠','✈️','🎓'].map(em => (
                <button key={em} onClick={() => setNewListEmoji(em)}
                  className="w-9 h-9 rounded-xl text-xl flex items-center justify-center cursor-pointer active:scale-90 transition-all"
                  style={{ background: newListEmoji === em ? 'rgba(139,92,246,0.25)' : 'rgba(255,255,255,0.05)', border: `1.5px solid ${newListEmoji === em ? '#8B5CF6' : 'rgba(255,255,255,0.08)'}` }}>
                  {em}
                </button>
              ))}
            </div>
            <input value={newListName} onChange={e => setNewListName(e.target.value)} autoFocus
              onKeyDown={e => { if (e.key === 'Enter') addList(); }}
              placeholder={A('اسم القائمة', 'List name')}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none bg-[#111] text-white border border-white/10" />
            <div className="flex gap-2">
              <button onClick={() => setShowAddList(false)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white/50 bg-white/5 cursor-pointer">{A('إلغاء','Cancel')}</button>
              <button onClick={addList} disabled={!newListName.trim()} className="flex-1 py-2.5 rounded-xl text-sm font-black text-white cursor-pointer" style={{ background: newListName.trim() ? '#8B5CF6' : 'rgba(255,255,255,0.06)' }}>{A('إنشاء','Create')}</button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <TodoEditSheet item={editing} lists={lists} A={A} lang={lang} onCancel={() => setEditing(null)} onSave={saveEdit} />
      )}

      {confirmDel !== null && (
        <ConfirmDialog
          title={A('حذف المهمة؟', 'Delete task?')}
          message={A('لا يمكن التراجع عن هذا.', "This can't be undone.")}
          onConfirm={() => remove(confirmDel)}
          onCancel={() => setConfirmDel(null)}
        />
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════
// Task card (TickTick / Things 3 style)
// ════════════════════════════════════════════════════════════════════════
const TaskCard: React.FC<{
  t: TodoItem; tk: ThemeTokens; dark: boolean; sort: string; filter: string; search: string;
  A: (ar: string, en: string) => string; cardBg: string;
  prioCol: (p: string) => string;
  dueLabel: (iso?: string) => { s: string; overdue: boolean } | null;
  toggleDone: (t: TodoItem) => void;
  setEditing: (t: TodoItem | null) => void;
  setStatsFor: (t: TodoItem | null) => void;
  reorder: (id: number, dir: -1 | 1) => void;
  setConfirmDel: (id: number | null) => void;
}> = ({ t, tk, dark, sort, A, prioCol, dueLabel, toggleDone, setEditing, setStatsFor, reorder, setConfirmDel }) => {
  const col = prioCol(t.priority);
  const due = dueLabel(t.dueAt);
  const subs = t.subtasks || [];
  const doneSubs = subs.filter(s => s.done).length;

  return (
    <div className="rounded-2xl px-3 py-2.5 flex items-start gap-2.5 active:scale-[0.99] transition-all"
      style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, boxShadow: '0 1px 3px rgba(0,0,0,0.25)', opacity: t.done ? 0.65 : 1 }}
      onClick={() => setEditing(t)}>

      {/* Circle checkbox */}
      <button onClick={e => { e.stopPropagation(); toggleDone(t); }}
        className="w-5 h-5 rounded-full flex-shrink-0 mt-0.5 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
        style={{ background: t.done ? col : 'transparent', border: `2px solid ${col}` }}>
        {t.done && <span className="text-white text-[12px] font-black leading-none">✓</span>}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium leading-snug" style={{ color: tk.ink, textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.5 : 1 }}>
          {t.text}
        </div>

        {/* Meta chips row */}
        {(due || t.reminderOn || subs.length > 0 || (t.recurring && t.recurring !== 'none')) && (
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {due && (
              <span className="text-[12px] font-bold" style={{ color: due.overdue ? '#E24B4A' : tk.inkSub }}>📅 {due.s}</span>
            )}
            {t.reminderOn && <span className="text-[12px]" style={{ color: tk.inkSub }}>🔔</span>}
            {subs.length > 0 && (
              <span className="text-[12px] font-bold" style={{ color: tk.inkSub }}>⬜ {doneSubs}/{subs.length}</span>
            )}
            {t.recurring && t.recurring !== 'none' && (
              <span className="text-[12px] font-bold px-1.5 py-0.5 rounded-md" style={{ background: 'rgba(139,92,246,0.15)', color: '#8B5CF6' }}>↻ {A(RECURRING.find(r => r.id === t.recurring)?.labelAr || t.recurring, t.recurring)}{t.streak ? ` · ${t.streak}🔥` : ''}</span>
            )}
          </div>
        )}

        {/* Subtask preview pills */}
        {subs.length > 0 && (
          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
            {subs.slice(0, 2).map(s => (
              <span key={s.id} className="text-[12px] px-1.5 py-0.5 rounded-md truncate max-w-[90px]"
                style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', color: tk.inkSub, textDecoration: s.done ? 'line-through' : 'none' }}>
                {s.text}
              </span>
            ))}
            {subs.length > 2 && (
              <span className="text-[12px] px-1.5 py-0.5 rounded-md" style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', color: tk.inkSub }}>+{subs.length - 2} {A('أكثر', 'more')}</span>
            )}
          </div>
        )}
      </div>

      {/* Right-side controls */}
      <div className="flex items-center gap-0.5 flex-shrink-0 mt-0.5" onClick={e => e.stopPropagation()}>
        <div className="w-2.5 h-2.5 rounded-full mr-1" style={{ background: col }} />
        {t.recurring && t.recurring !== 'none' && (
          <button onClick={() => setStatsFor(t)} className="w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer active:scale-90 text-[12px]"
            style={{ color: tk.inkSub }}>📊</button>
        )}
        <button onClick={() => setConfirmDel(t.id)} className="w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer active:scale-90 text-[12px]"
          style={{ color: 'rgba(226,75,74,0.45)' }}>✕</button>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════
// Edit sheet
// ════════════════════════════════════════════════════════════════════════
const TodoEditSheet: React.FC<{
  item: TodoItem; lists: TodoListType[]; A: (ar: string, en: string) => string; lang: string;
  onCancel: () => void; onSave: (t: TodoItem) => void;
}> = ({ item, lists, A, lang, onCancel, onSave }) => {
  const [f, setF] = useState<TodoItem>({ ...item, subtasks: item.subtasks ? [...item.subtasks] : [] });
  const [subText, setSubText] = useState('');
  const [showDue, setShowDue] = useState(false);
  const upd = (p: Partial<TodoItem>) => setF(prev => ({ ...prev, ...p }));

  const addSub = () => { const t = subText.trim(); if (!t) return; upd({ subtasks: [...(f.subtasks || []), { id: Date.now(), text: t, done: false }] }); setSubText(''); };
  const toggleSub = (id: number) => upd({ subtasks: (f.subtasks || []).map(s => s.id === id ? { ...s, done: !s.done } : s) });
  const removeSub = (id: number) => upd({ subtasks: (f.subtasks || []).filter(s => s.id !== id) });

  const dueSummary = f.dueAt
    ? new Date(f.dueAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + (f.reminderOn ? ' 🔔' : '')
    : A('بدون موعد', 'No date');

  const canSave = f.text.trim().length > 0;

  return (
    <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onCancel}>
      <div onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0d0d0d] border border-white/10 rounded-3xl p-5 pb-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-white/15 mx-auto" />

        <input value={f.text} onChange={e => upd({ text: e.target.value })} autoFocus placeholder={A('المهمة', 'Task')}
          className="w-full px-3.5 py-3 rounded-xl text-sm outline-none bg-[#111] text-white border border-white/10" />

        {/* Due & reminder row → opens DueSheet */}
        <button onClick={() => setShowDue(true)}
          className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#111] border border-white/10 cursor-pointer">
          <span className="text-[13px] font-bold text-white/80">📅 {A('الموعد والتذكير', 'Date & reminder')}</span>
          <span className="text-[12px] font-black text-[#8B5CF6]">{dueSummary} ›</span>
        </button>

        {/* list */}
        <div>
          <div className="text-[12px] font-black uppercase tracking-widest text-white/40 mb-2">{A('القائمة', 'List')}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {lists.map(l => (
              <button key={l.id} onClick={() => upd({ listId: l.id })}
                className="px-3 py-1.5 rounded-full text-[12px] font-black cursor-pointer"
                style={{ background: f.listId === l.id ? '#8B5CF6' : 'rgba(255,255,255,0.06)', color: f.listId === l.id ? '#fff' : 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.1)' }}>
                {l.emoji || '📋'} {l.name}
              </button>
            ))}
          </div>
        </div>

        {/* priority */}
        <div>
          <div className="text-[12px] font-black uppercase tracking-widest text-white/40 mb-2">{A('الأولوية', 'Priority')}</div>
          <div className="flex gap-2">
            {PRIORITIES.map(p => {
              const icon = p.id === 'low' ? '🟢' : p.id === 'medium' ? '🟡' : '🔴';
              return (
                <button key={p.id} onClick={() => upd({ priority: p.id })}
                  className="flex-1 min-w-0 py-2.5 rounded-xl text-[12px] font-black cursor-pointer active:scale-95 flex items-center justify-center gap-1"
                  style={{ background: f.priority === p.id ? p.col : '#111', color: f.priority === p.id ? '#0a0a0a' : 'rgba(255,255,255,0.45)', border: `1px solid ${f.priority === p.id ? p.col : 'rgba(255,255,255,0.08)'}` }}>
                  <span>{icon}</span>{A(p.labelAr, p.labelEn)}
                </button>
              );
            })}
          </div>
        </div>

        {/* subtasks */}
        <div>
          <div className="text-[12px] font-black uppercase tracking-widest text-white/40 mb-2">{A('مهام فرعية', 'Subtasks')}</div>
          <div className="flex flex-col gap-1.5">
            {(f.subtasks || []).map(s => (
              <div key={s.id} className="flex items-center gap-2">
                <button onClick={() => toggleSub(s.id)} className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: s.done ? '#1D9E75' : 'transparent', border: '2px solid #1D9E75' }}>
                  {s.done && <span className="text-white text-[12px] font-black">✓</span>}
                </button>
                <span className="flex-1 min-w-0 text-[13px] text-white/80 break-words" style={{ textDecoration: s.done ? 'line-through' : 'none' }}>{s.text}</span>
                <button onClick={() => removeSub(s.id)} className="text-xs text-white/30 cursor-pointer flex-shrink-0">✕</button>
              </div>
            ))}
            <div className="flex items-center gap-2 mt-1">
              <input value={subText} onChange={e => setSubText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addSub(); }}
                placeholder={A('أضف خطوة', 'Add a step')}
                className="flex-1 min-w-0 px-3 py-2 rounded-lg text-[13px] outline-none bg-[#111] text-white border border-white/10" />
              <button onClick={addSub} className="px-3 py-2 rounded-lg text-[13px] font-black text-white/70 bg-white/8 cursor-pointer flex-shrink-0">＋</button>
            </div>
          </div>
        </div>

        {/* note */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[12px] font-black uppercase tracking-widest text-white/40">{A('ملاحظة', 'Note')}</div>
            {(f.note || '').length > 0 && <span className="text-[12px] text-white/25">{(f.note || '').length} {A('حرف','chars')}</span>}
          </div>
          <textarea value={f.note || ''} onChange={e => upd({ note: e.target.value })} rows={3} placeholder={A('تفاصيل إضافية...', 'Extra details…')}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none bg-[#111] text-white border border-white/10 resize-none" />
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white/50 bg-white/5 border border-white/10 cursor-pointer">{A('إلغاء', 'Cancel')}</button>
          <button onClick={() => canSave && onSave({ ...f, text: f.text.trim() })} disabled={!canSave}
            className="flex-[2] py-3 rounded-2xl text-sm font-black text-white cursor-pointer" style={{ background: canSave ? '#8B5CF6' : 'rgba(255,255,255,0.06)' }}>
            {A('حفظ', 'Save')}
          </button>
        </div>
      </div>

      {showDue && (
        <DueSheet item={f} A={A} lang={lang} onCancel={() => setShowDue(false)} onDone={p => { upd(p); setShowDue(false); }} />
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════
// Due / reminder / repeat / sound sheet
// ════════════════════════════════════════════════════════════════════════
const DUE_DAYS_EN = ['S','M','T','W','T','F','S'];
const DUE_DAYS_AR = ['أ','ث','ث','أ','خ','ج','س'];

const DueSheet: React.FC<{
  item: TodoItem; A: (ar: string, en: string) => string; lang: string;
  onCancel: () => void; onDone: (p: Partial<TodoItem>) => void;
}> = ({ item, A, lang, onCancel, onDone }) => {
  const init = item.dueAt ? new Date(item.dueAt) : null;
  const [selected, setSelected] = useState<Date | null>(init);
  const [hasTime, setHasTime] = useState<boolean>(!!(init && (init.getHours() || init.getMinutes())));
  const [reminderOn, setReminderOn] = useState<boolean>(!!item.reminderOn);
  const [soundId, setSoundId] = useState<string>(item.reminderSoundId || '');
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekly'>(item.recurring || 'none');
  const [monthCursor, setMonthCursor] = useState<Date>(init || new Date());

  // Picking a date/time is the whole point of the "Date & reminder" row, so a
  // reminder turns itself ON when a date is chosen (the user can still toggle it
  // off). Without this the toggle sat off-by-default and tasks saved silently
  // with no reminder — the "I set a time but got nothing" bug.
  const armReminder = () => { setReminderOn(true); AppBlocker.requestNotificationPermission().catch(() => {}); };
  const setQuick = (d: Date | null) => { setSelected(d); if (d) { setMonthCursor(d); armReminder(); } };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  const threeDays = new Date(today); threeDays.setDate(today.getDate() + 3);
  const weekend = new Date(today); weekend.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7));

  const pickTime = async () => {
    try {
      const base = selected || new Date();
      const r = await AppBlocker.pickTime({ hour: base.getHours() || 9, minutes: base.getMinutes() || 0 });
      if (!r.cancelled && r.hour != null) {
        const d = new Date(selected || new Date());
        d.setHours(r.hour, r.minutes || 0, 0, 0);
        setSelected(d); setHasTime(true); armReminder();
      }
    } catch {}
  };

  const buildMonth = () => {
    const y = monthCursor.getFullYear(), m = monthCursor.getMonth();
    const first = new Date(y, m, 1);
    const startDow = first.getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startDow; i++) days.push(null);
    const dim = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) days.push(new Date(y, m, d));
    return days;
  };
  const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && a.toDateString() === b.toDateString();

  const commit = () => {
    if (!selected) { onDone({ dueAt: undefined, reminderOn: false, recurring: repeat }); return; }
    const d = new Date(selected);
    if (!hasTime) d.setHours(9, 0, 0, 0);
    onDone({ dueAt: d.toISOString(), reminderOn, reminderSoundId: soundId, recurring: repeat });
  };

  const qbtn = (label: string, active: boolean, onClick: () => void) => (
    <button onClick={onClick} className="px-3 py-1.5 rounded-full text-[12px] font-black cursor-pointer active:scale-95 flex-shrink-0"
      style={{ background: active ? '#8B5CF6' : 'rgba(255,255,255,0.06)', color: active ? '#fff' : 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)' }}>{label}</button>
  );

  return (
    <div className="fixed inset-0 z-[320] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onCancel}>
      <div onClick={e => e.stopPropagation()} className="w-full max-w-lg bg-[#0d0d0d] border border-white/10 rounded-3xl p-5 pb-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-white/15 mx-auto" />

        {/* Month calendar */}
        <div className="flex items-center justify-between">
          <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))} className="w-8 h-8 rounded-lg bg-white/8 text-white cursor-pointer">‹</button>
          <span className="text-sm font-black text-white">{monthCursor.toLocaleString(undefined, { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))} className="w-8 h-8 rounded-lg bg-white/8 text-white cursor-pointer">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {(lang === 'ar' ? DUE_DAYS_AR : DUE_DAYS_EN).map((d, i) => <div key={i} className="text-[12px] font-black text-white/30 py-1">{d}</div>)}
          {buildMonth().map((d, i) => (
            <button key={i} disabled={!d} onClick={() => { if (!d) return; setSelected(prev => { const nd = new Date(d); if (prev && hasTime) nd.setHours(prev.getHours(), prev.getMinutes()); return nd; }); setMonthCursor(d); armReminder(); }}
              className="aspect-square rounded-lg text-[12px] font-bold cursor-pointer flex items-center justify-center"
              style={{ background: sameDay(d, selected) ? '#8B5CF6' : 'transparent', color: !d ? 'transparent' : sameDay(d, selected) ? '#fff' : sameDay(d, new Date()) ? '#FAC775' : 'rgba(255,255,255,0.7)' }}>
              {d ? d.getDate() : ''}
            </button>
          ))}
        </div>

        {/* Quick chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {qbtn(A('اليوم','Today'), sameDay(selected, today), () => setQuick(new Date(today)))}
          {qbtn(A('غداً','Tomorrow'), sameDay(selected, tomorrow), () => setQuick(new Date(tomorrow)))}
          {qbtn(A('بعد ٣ أيام','3 Days'), sameDay(selected, threeDays), () => setQuick(new Date(threeDays)))}
          {qbtn(A('نهاية الأسبوع','Weekend'), sameDay(selected, weekend), () => setQuick(new Date(weekend)))}
          {qbtn(A('بدون','No date'), !selected, () => setQuick(null))}
        </div>

        {/* Time */}
        <button onClick={pickTime} className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#111] border border-white/10 cursor-pointer">
          <span className="text-[13px] font-bold text-white/80">🕐 {A('الوقت','Time')}</span>
          <span className="text-[12px] font-black text-[#8B5CF6]">{hasTime && selected ? selected.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : A('بدون','None')}</span>
        </button>

        {/* Reminder toggle — turning it ON asks for notification permission
            in-context, because a To-Do-only user is otherwise never prompted
            and the reminder fires into the void. */}
        <button onClick={() => setReminderOn(v => {
          const next = !v;
          // Exact scheduling is already covered by the app's USE_EXACT_ALARM
          // grant; the missing piece for To-Do users is the notification prompt.
          if (next) AppBlocker.requestNotificationPermission().catch(() => {});
          return next;
        })} className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#111] border border-white/10 cursor-pointer">
          <span className="text-[13px] font-bold text-white/80">🔔 {A('تذكير','Reminder')}</span>
          <span className="w-11 h-6 rounded-full flex items-center px-0.5 transition-all" style={{ background: reminderOn ? '#1D9E75' : 'rgba(255,255,255,0.15)' }}>
            <span className="w-5 h-5 rounded-full bg-white transition-all" style={{ marginLeft: reminderOn ? 20 : 0 }} />
          </span>
        </button>
        {reminderOn && !selected && (
          <div className="text-[12px] text-[#FAC775] leading-snug -mt-1 px-1">
            {A('اختر تاريخاً ووقتاً أعلاه حتى يعمل التذكير.','Pick a date & time above for the reminder to work.')}
          </div>
        )}

        {/* Sound picker */}
        {reminderOn && (
          <div>
            <div className="text-[12px] font-black uppercase tracking-widest text-white/40 mb-2">{A('صوت التذكير','Reminder sound')}</div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {SOUND_OPTIONS.map(s => (
                <button key={s.id} onClick={() => setSoundId(s.id)} className="px-3 py-1.5 rounded-full text-[12px] font-black cursor-pointer flex-shrink-0"
                  style={{ background: soundId === s.id ? '#8B5CF6' : 'rgba(255,255,255,0.06)', color: soundId === s.id ? '#fff' : 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  {A(s.labelAr, s.labelEn)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Repeat */}
        <div>
          <div className="text-[12px] font-black uppercase tracking-widest text-white/40 mb-2">{A('التكرار','Repeat')}</div>
          <div className="flex gap-2">
            {RECURRING.map(r => (
              <button key={r.id} onClick={() => setRepeat(r.id)} className="flex-1 min-w-0 py-2.5 rounded-xl text-[12px] font-black cursor-pointer active:scale-95"
                style={{ background: repeat === r.id ? '#8B5CF6' : '#111', color: repeat === r.id ? '#fff' : 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.08)' }}>
                {A(r.labelAr, r.labelEn)}
              </button>
            ))}
          </div>
        </div>

        {/* Reminders can't fire in the past — a time set for "now" or earlier
            silently does nothing, so say so before the user saves. */}
        {reminderOn && selected && (() => {
          const d = new Date(selected); if (!hasTime) d.setHours(9, 0, 0, 0);
          return d.getTime() <= Date.now() + 60_000;
        })() && (
          <div className="text-[12px] text-[#E24B4A] font-bold leading-snug px-1 -mt-1">
            {A('⚠️ هذا الوقت مضى — اختر وقتاً لاحقاً ليصلك التذكير.','⚠️ That time has passed — pick a later time to get the reminder.')}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 py-3 rounded-2xl text-sm font-bold text-white/50 bg-white/5 border border-white/10 cursor-pointer">{A('إلغاء','Cancel')}</button>
          <button onClick={commit} className="flex-[2] py-3 rounded-2xl text-sm font-black text-white cursor-pointer" style={{ background: '#8B5CF6' }}>{A('تم','Done')}</button>
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════
// Per-task stats page
// ════════════════════════════════════════════════════════════════════════
const TodoStats: React.FC<{
  item: TodoItem; A: (ar: string, en: string) => string; lang: string; tk: ThemeTokens; dark: boolean; onBack: () => void;
}> = ({ item, A, lang, tk, dark, onBack }) => {
  const [monthCursor, setMonthCursor] = useState<Date>(new Date());
  const done = new Set(item.completedDates || []);
  const cardBg = dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.75)';

  const buildMonth = () => {
    const y = monthCursor.getFullYear(), m = monthCursor.getMonth();
    const startDow = new Date(y, m, 1).getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startDow; i++) days.push(null);
    const dim = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) days.push(new Date(y, m, d));
    return days;
  };
  const key = (d: Date) => { const off = d.getTimezoneOffset(); return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10); };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-4 pb-24">
      <div className="flex items-center gap-3 py-3">
        <button onClick={onBack} className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer active:scale-95" style={{ background: tk.chipBg, border: `1px solid ${tk.chipBorder}` }}>
          <span style={{ color: tk.ink }}>←</span>
        </button>
        <div className="flex-1 min-w-0 font-black text-base truncate" style={{ color: tk.ink }}>{item.text}</div>
      </div>

      {item.dueAt && item.reminderOn && (
        <div className="text-[12px] mb-3" style={{ color: tk.inkSub }}>🔔 {A('تذكير في','Reminder at')} {new Date(item.dueAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div>
      )}

      <div className="text-[12px] font-black uppercase tracking-widest mb-2" style={{ color: tk.inkSub }}>{A('إجمالي الإنجاز','Total completion')}</div>
      <div className="flex gap-3 mb-5">
        <div className="flex-1 rounded-2xl p-4 text-center" style={{ background: cardBg, border: `1px solid ${tk.chipBorder}` }}>
          <div className="text-3xl font-black" style={{ color: tk.ink }}>{(item.completedDates || []).length}</div>
          <div className="text-[12px] mt-1" style={{ color: tk.inkSub }}>{A('أيام','Total Days')}</div>
        </div>
        <div className="flex-1 rounded-2xl p-4 text-center" style={{ background: cardBg, border: `1px solid ${tk.chipBorder}` }}>
          <div className="text-3xl font-black" style={{ color: '#E24B4A' }}>{item.streak || 0}</div>
          <div className="text-[12px] mt-1" style={{ color: tk.inkSub }}>{A('سلسلة','Streak Days')}</div>
        </div>
      </div>

      <div className="text-[12px] font-black uppercase tracking-widest mb-2" style={{ color: tk.inkSub }}>{A('تقويم الأداء','Performance calendar')}</div>
      <div className="rounded-2xl p-4" style={{ background: cardBg, border: `1px solid ${tk.chipBorder}` }}>
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))} className="w-8 h-8 rounded-lg cursor-pointer" style={{ background: tk.chipBg, color: tk.ink }}>‹</button>
          <span className="text-sm font-black" style={{ color: tk.ink }}>{monthCursor.toLocaleString(undefined, { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))} className="w-8 h-8 rounded-lg cursor-pointer" style={{ background: tk.chipBg, color: tk.ink }}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {(lang === 'ar' ? DUE_DAYS_AR : DUE_DAYS_EN).map((d, i) => <div key={i} className="text-[12px] font-black py-1" style={{ color: tk.inkSub }}>{d}</div>)}
          {buildMonth().map((d, i) => {
            const hit = d && done.has(key(d));
            return (
              <div key={i} className="aspect-square rounded-lg text-[12px] font-bold flex items-center justify-center"
                style={{ background: hit ? '#1D9E75' : (d ? tk.chipBg : 'transparent'), color: !d ? 'transparent' : hit ? '#fff' : tk.inkSub }}>
                {d ? d.getDate() : ''}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TodoList;

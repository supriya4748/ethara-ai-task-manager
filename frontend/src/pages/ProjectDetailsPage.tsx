import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useProjectQuery, useAddMemberMutation, useRemoveMemberMutation } from '../hooks/useProjects';
import {
  useTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
  useDeleteTaskMutation,
} from '../hooks/useTasks';
import { TaskSummary, TaskStatus, TaskPriority } from '../services/taskService';
import {
  ArrowLeft,
  UserPlus,
  Shield,
  Trash2,
  Edit2,
  Loader2,
  Calendar,
  ClipboardList,
  Plus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  Filter,
  AlertCircle,
  X,
  UserCheck,
} from 'lucide-react';

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const { data: project, isLoading: isProjectLoading, error: projectError } = useProjectQuery(id || '');
  const { data: tasks, isLoading: isTasksLoading } = useTasksQuery({ projectId: id });

  const createTaskMutation = useCreateTaskMutation();
  const updateTaskMutation = useUpdateTaskMutation();
  const updateStatusMutation = useUpdateTaskStatusMutation();
  const deleteTaskMutation = useDeleteTaskMutation(id);

  const addMemberMutation = useAddMemberMutation(id || '');
  const removeMemberMutation = useRemoveMemberMutation(id || '');

  // Project membership enrollment state
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [memberSuccess, setMemberSuccess] = useState('');

  // Kanban filters & search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<'ALL' | TaskPriority>('ALL');
  const [selectedAssignee, setSelectedAssignee] = useState<'ALL' | string>('ALL');
  const [showOnlyOverdue, setShowOnlyOverdue] = useState(false);

  // Task Creation Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createPriority, setCreatePriority] = useState<TaskPriority>('MEDIUM');
  const [createStatus, setCreateStatus] = useState<TaskStatus>('TODO');
  const [createDueDate, setCreateDueDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().substring(0, 10);
  });
  const [createAssignedToId, setCreateAssignedToId] = useState('');
  const [createTitleTouched, setCreateTitleTouched] = useState(false);
  const [createError, setCreateError] = useState('');

  // Task Editing Modal state (Admins only)
  const [editingTask, setEditingTask] = useState<TaskSummary | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('MEDIUM');
  const [editStatus, setEditStatus] = useState<TaskStatus>('TODO');
  const [editDueDate, setEditDueDate] = useState('');
  const [editAssignedToId, setEditAssignedToId] = useState('');
  const [editTitleTouched, setEditTitleTouched] = useState(false);
  const [editError, setEditError] = useState('');

  const isAdmin = currentUser?.role === 'ADMIN';

  // Overdue status check
  const isTaskOverdue = (task: TaskSummary) => {
    return task.status !== 'DONE' && new Date(task.dueDate) < new Date();
  };

  // Add Teammate logic
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError('');
    setMemberSuccess('');
    setEmailTouched(true);
    
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      showToast('Please enter a valid teammate email address.', 'warning');
      return;
    }

    try {
      const added = await addMemberMutation.mutateAsync(email);
      setMemberSuccess(`Successfully added ${added.name}!`);
      showToast(`Teammate "${added.name}" joined the project roster!`, 'success');
      setEmail('');
      setEmailTouched(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to add member.';
      setMemberError(msg);
      showToast(msg, 'error');
    }
  };

  // Remove Teammate logic
  const handleRemoveMember = async (userId: string, name: string) => {
    if (window.confirm(`Evict team member "${name}"?`)) {
      try {
        await removeMemberMutation.mutateAsync(userId);
        showToast(`Teammate "${name}" evicted from project roster.`, 'success');
      } catch (err: any) {
        const msg = err.response?.data?.message || 'Failed to remove member.';
        showToast(msg, 'error');
      }
    }
  };

  // Shift status using quick-move arrows
  const handleShiftStatus = async (task: TaskSummary, direction: 'PREV' | 'NEXT') => {
    const statuses: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
    const currentIndex = statuses.indexOf(task.status);
    let nextIndex = currentIndex;

    if (direction === 'PREV' && currentIndex > 0) nextIndex--;
    if (direction === 'NEXT' && currentIndex < statuses.length - 1) nextIndex++;

    if (nextIndex !== currentIndex) {
      try {
        await updateStatusMutation.mutateAsync({
          id: task.id,
          status: statuses[nextIndex],
        });
        showToast(`Task status shifted to ${statuses[nextIndex]}!`, 'success');
      } catch (err: any) {
        const msg = err.response?.data?.message || 'Failed to move task.';
        showToast(msg, 'error');
      }
    }
  };

  // Select input status transition
  const handleSelectStatus = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await updateStatusMutation.mutateAsync({
        id: taskId,
        status: newStatus,
      });
      showToast(`Task status changed to ${newStatus}!`, 'success');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to transition task.';
      showToast(msg, 'error');
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId: string, title: string) => {
    if (window.confirm(`Delete task "${title}"? This cannot be undone.`)) {
      try {
        await deleteTaskMutation.mutateAsync(taskId);
        showToast('Task deleted successfully!', 'success');
      } catch (err: any) {
        const msg = err.response?.data?.message || 'Failed to delete task.';
        showToast(msg, 'error');
      }
    }
  };

  // Create Task submit handler
  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreateTitleTouched(true);

    if (!createTitle.trim()) {
      setCreateError('Task title is required.');
      showToast('Task title cannot be blank.', 'warning');
      return;
    }
    if (!createDueDate) {
      setCreateError('Task due date is required.');
      showToast('Please select a due date.', 'warning');
      return;
    }

    try {
      await createTaskMutation.mutateAsync({
        title: createTitle,
        description: createDescription || undefined,
        status: createStatus,
        priority: createPriority,
        dueDate: new Date(createDueDate).toISOString(),
        projectId: id || '',
        assignedToId: createAssignedToId || null,
      });
      showToast('Task created successfully!', 'success');
      setIsCreateModalOpen(false);
      setCreateTitle('');
      setCreateDescription('');
      setCreatePriority('MEDIUM');
      setCreateStatus('TODO');
      setCreateTitleTouched(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create task.';
      setCreateError(msg);
      showToast(msg, 'error');
    }
  };

  // Open Edit Task Modal
  const handleOpenEditModal = (task: TaskSummary) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditDueDate(new Date(task.dueDate).toISOString().substring(0, 10));
    setEditAssignedToId(task.assignedToId || '');
    setEditTitleTouched(false);
    setEditError('');
  };

  // Edit Task submit handler (Admin only)
  const handleEditTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    setEditTitleTouched(true);

    if (!editingTask) return;
    if (!editTitle.trim()) {
      setEditError('Task title is required.');
      showToast('Task title cannot be blank.', 'warning');
      return;
    }
    if (!editDueDate) {
      setEditError('Due date is required.');
      showToast('Please select a due date.', 'warning');
      return;
    }

    try {
      // 1. Update basic properties
      await updateTaskMutation.mutateAsync({
        id: editingTask.id,
        data: {
          title: editTitle,
          description: editDescription || undefined,
          priority: editPriority,
          dueDate: new Date(editDueDate).toISOString(),
          assignedToId: editAssignedToId || null,
        },
      });

      // 2. If status was changed, update status separately
      if (editStatus !== editingTask.status) {
        await updateStatusMutation.mutateAsync({
          id: editingTask.id,
          status: editStatus,
        });
      }

      showToast('Task details modified successfully!', 'success');
      setEditingTask(null);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save changes.';
      setEditError(msg);
      showToast(msg, 'error');
    }
  };

  if (isProjectLoading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-10 bg-slate-200 rounded-xl w-36"></div>
        {/* Banner Skeleton */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div className="h-5 bg-slate-200 rounded-lg w-28"></div>
            <div className="h-8 bg-slate-200 rounded-lg w-2/3"></div>
            <div className="h-4 bg-slate-200 rounded-lg w-5/6"></div>
          </div>
          <div className="space-y-3 w-48">
            <div className="h-4 bg-slate-200 rounded-lg w-full"></div>
            <div className="h-4 bg-slate-200 rounded-lg w-5/6"></div>
            <div className="h-4 bg-slate-200 rounded-lg w-2/3"></div>
          </div>
        </div>
        
        {/* Board Skeleton Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="h-96 bg-white border border-slate-200 rounded-3xl p-6"></div>
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4 h-96 space-y-4">
                <div className="h-5 bg-slate-200 rounded-lg w-1/2 mb-4"></div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="h-3 bg-slate-200 rounded w-1/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-5/6"></div>
                  <div className="h-3 bg-slate-200 rounded w-full"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => navigate('/projects')}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm font-semibold transition-colors bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </button>
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-3xl p-8 text-center max-w-lg mx-auto shadow-sm" role="alert">
          <h3 className="font-bold text-xl">Project Access Error</h3>
          <p className="text-sm mt-2">
            { (projectError as any)?.response?.data?.message || 'The project requested does not exist or you do not have permission to view it.' }
          </p>
        </div>
      </div>
    );
  }

  // Teammates drawn from project roster
  const teammates = project.members.map((m) => m.user);

  // Client side filtering for fluid search experiences
  const filteredTasks = tasks?.filter((task) => {
    const matchesPriority = selectedPriority === 'ALL' || task.priority === selectedPriority;
    const matchesAssignee = selectedAssignee === 'ALL' || task.assignedToId === selectedAssignee;
    const matchesOverdue = !showOnlyOverdue || isTaskOverdue(task);
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesPriority && matchesAssignee && matchesOverdue && matchesSearch;
  }) || [];

  // Group columns
  const columns: Record<TaskStatus, TaskSummary[]> = {
    TODO: filteredTasks.filter((t) => t.status === 'TODO'),
    IN_PROGRESS: filteredTasks.filter((t) => t.status === 'IN_PROGRESS'),
    IN_REVIEW: filteredTasks.filter((t) => t.status === 'IN_REVIEW'),
    DONE: filteredTasks.filter((t) => t.status === 'DONE'),
  };

  const columnMetadata: Record<TaskStatus, { label: string; color: string; bg: string; dot: string }> = {
    TODO: { label: 'To Do', color: 'text-slate-600 border-slate-200', bg: 'bg-slate-100', dot: 'bg-slate-400' },
    IN_PROGRESS: { label: 'In Progress', color: 'text-primary-600 border-primary-100', bg: 'bg-primary-50/50', dot: 'bg-primary-500' },
    IN_REVIEW: { label: 'In Review', color: 'text-amber-600 border-amber-100', bg: 'bg-amber-50/50', dot: 'bg-amber-500' },
    DONE: { label: 'Done', color: 'text-emerald-600 border-emerald-100', bg: 'bg-emerald-50/50', dot: 'bg-emerald-500' },
  };

  return (
    <div className="space-y-8">
      {/* Back and Navigation Header */}
      <div className="flex justify-between items-center">
        <button
          onClick={() => navigate('/projects')}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm font-semibold transition-colors bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm hover:border-slate-300"
          aria-label="Back to Projects list"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </button>
      </div>

      {/* Project Meta Card Banner */}
      <header className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-50 border border-primary-100 text-primary-600 rounded-full text-xs font-bold uppercase tracking-wider">
            Active Project Board
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">{project.name}</h1>
          <p className="text-slate-500 text-sm md:text-base leading-relaxed">
            {project.description || 'No descriptive overview provided for this project.'}
          </p>
        </div>

        <div className="flex flex-col justify-end gap-3 text-xs text-slate-400 md:border-l border-slate-100 md:pl-8 md:min-w-[200px]">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary-400" />
            <span>Owner: <strong className="text-slate-700 font-semibold">{project.owner.name}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary-400" />
            <span>Created: {new Date(project.createdAt).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary-400" />
            <span>Total Tasks: {tasks?.length || 0}</span>
          </div>
        </div>
      </header>

      {/* Main Roster & Board Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Column: Team roster & Project details */}
        <aside className="lg:col-span-1 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6 self-start">
          <div>
            <h3 className="text-base font-bold text-slate-900">Project Membership</h3>
            <p className="text-xs text-slate-400 mt-0.5">Platform users with permission to access this project team.</p>
          </div>

          {/* Members List */}
          <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
            {project.members.map((member) => {
              const isProjectOwner = project.ownerId === member.userId;
              const isMe = currentUser?.id === member.userId;
              
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2.5 border border-slate-100 rounded-2xl hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 shrink-0 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl flex items-center justify-center font-bold text-xs uppercase">
                      {member.user.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1 truncate">
                        {member.user.name}
                        {isMe && <span className="text-[9px] bg-slate-200 text-slate-600 px-1 rounded font-normal">You</span>}
                      </h4>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{member.user.email}</p>
                    </div>
                  </div>

                  <div className="shrink-0 ml-2 flex items-center gap-1.5">
                    {isProjectOwner ? (
                      <span className="text-[9px] font-bold text-primary-600 bg-primary-50 border border-primary-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Owner
                      </span>
                    ) : (
                      <>
                        <span className="text-[9px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {member.user.role}
                        </span>
                        {isAdmin && (
                          <button
                            onClick={() => handleRemoveMember(member.userId, member.user.name)}
                            disabled={removeMemberMutation.isPending}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Evict Member"
                            aria-label={`Evict teammate ${member.user.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Member Form (Admin Only) */}
          {isAdmin && (
            <form onSubmit={handleAddMember} className="space-y-2 border-t border-slate-100 pt-4">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Invite Teammate
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="user@example.com"
                  className={`flex-1 px-3 py-1.5 border ${
                    emailTouched && (!email.trim() || !/\S+@\S+\.\S+/.test(email))
                      ? 'border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-primary-500'
                  } rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 placeholder-slate-400 transition-all`}
                  disabled={addMemberMutation.isPending}
                />
                <button
                  type="submit"
                  disabled={addMemberMutation.isPending}
                  className="p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-colors inline-flex items-center justify-center shrink-0"
                  title="Invite User"
                  aria-label="Invite teammate by email"
                >
                  {addMemberMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                </button>
              </div>
              {emailTouched && !email.trim() && (
                <p className="text-[10px] text-rose-500 font-semibold mt-1">Email is required.</p>
              )}
              {emailTouched && email.trim() && !/\S+@\S+\.\S+/.test(email) && (
                <p className="text-[10px] text-rose-500 font-semibold mt-1">Enter a valid email.</p>
              )}
              {memberError && (
                <p className="text-[10px] text-red-600 bg-red-50 border border-red-100 rounded-lg p-2 text-center" role="alert">
                  {memberError}
                </p>
              )}
              {memberSuccess && (
                <p className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-lg p-2 text-center" role="alert">
                  {memberSuccess}
                </p>
              )}
            </form>
          )}

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs text-slate-500 leading-relaxed">
            <p className="font-semibold text-slate-700 mb-1">Collaborative Project</p>
            Standard Members can create new tasks and assign them to any teammate in the project roster list shown above.
          </div>
        </aside>

        {/* Right Column (Colspan 3): Full Kanban Task Board */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* Header Board Controls & Add Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Task Boards</h2>
              <p className="text-xs text-slate-500">Filters are applied in real-time below.</p>
            </div>
            
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold rounded-xl shadow-md shadow-primary-500/10 transition-colors self-start sm:self-auto hover:scale-[1.02]"
              aria-label="Create New Task"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </button>
          </div>

          {/* Real-time Filters & Search Strip */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title, description, or keyword..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-primary-500 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600" aria-label="Clear search">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Advanced Filter Indicators */}
              <div className="flex flex-wrap gap-2.5 items-center">
                {/* Priority filter */}
                <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
                  <Filter className="h-3 w-3 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Priority:</span>
                  <select
                    value={selectedPriority}
                    onChange={(e) => setSelectedPriority(e.target.value as any)}
                    className="bg-transparent text-[11px] font-bold text-slate-600 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="LOW">Low Only</option>
                    <option value="MEDIUM">Medium Only</option>
                    <option value="HIGH">High Only</option>
                  </select>
                </div>

                {/* Assignee filter */}
                <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
                  <Filter className="h-3 w-3 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Assignee:</span>
                  <select
                    value={selectedAssignee}
                    onChange={(e) => setSelectedAssignee(e.target.value)}
                    className="bg-transparent text-[11px] font-bold text-slate-600 focus:outline-none cursor-pointer max-w-[130px]"
                  >
                    <option value="ALL">All Teammates</option>
                    {teammates.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Overdue filter check button */}
                <button
                  onClick={() => setShowOnlyOverdue(!showOnlyOverdue)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${
                    showOnlyOverdue
                      ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-sm font-extrabold'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                  }`}
                  aria-pressed={showOnlyOverdue}
                >
                  <Clock className="h-3 w-3" />
                  Show Overdue
                </button>
              </div>
            </div>
          </div>

          {/* Kanban Board Swimlanes Grid: momentum scrolling for mobile devices */}
          {isTasksLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
              <p className="text-slate-400 text-xs font-semibold mt-2">Loading tasks database...</p>
            </div>
          ) : (
            <div 
              className="flex overflow-x-auto pb-4 gap-4 items-start md:grid md:grid-cols-4 md:overflow-visible md:pb-0 scroll-smooth snap-x snap-mandatory scrollbar-thin scrollbar-thumb-slate-200"
              style={{ WebkitOverflowScrolling: 'touch' }} // Smooth iOS touch momentum scroll
            >
              {(Object.keys(columns) as TaskStatus[]).map((status) => {
                const columnTasks = columns[status];
                const meta = columnMetadata[status];

                return (
                  <div
                    key={status}
                    className="bg-slate-50 border border-slate-200/50 rounded-2xl p-3 space-y-3 min-h-[520px] shrink-0 w-[285px] sm:w-[320px] md:w-auto snap-center flex flex-col"
                  >
                    {/* Swimlane Column Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200/40 shrink-0">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`}></span>
                        {meta.label}
                      </span>
                      <span className="bg-slate-200/70 px-2 py-0.5 rounded-md text-[10px] font-bold text-slate-500">
                        {columnTasks.length}
                      </span>
                    </div>

                    {/* Task Cards Deck */}
                    <div className="space-y-2.5 flex-1 overflow-y-auto">
                      {columnTasks.length === 0 ? (
                        <div className="border border-dashed border-slate-200 rounded-2xl py-12 px-4 text-center text-xs text-slate-400 flex flex-col items-center justify-center space-y-2 bg-white/50">
                          <UserCheck className="h-5 w-5 text-slate-300" />
                          <span>No tasks in {meta.label}</span>
                        </div>
                      ) : (
                        columnTasks.map((task) => {
                          const isOverdue = isTaskOverdue(task);
                          // Authorization check for card movements: Admins see it always; Members see if assignee or creator.
                          const canMove = isAdmin || currentUser?.id === task.assignedToId || currentUser?.id === task.createdById;

                          return (
                            <article
                              key={task.id}
                              className={`bg-white border ${
                                isOverdue ? 'border-rose-200 bg-rose-50/10' : 'border-slate-200/80 hover:border-slate-300'
                              } rounded-2xl p-4 shadow-sm hover:shadow-md transition-all space-y-3 relative group/card`}
                            >
                              {/* Task Card Header Action Pills */}
                              <div className="flex justify-between items-start gap-2">
                                {/* Priority Tag Badge */}
                                <span
                                  className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border ${
                                    task.priority === 'HIGH'
                                      ? 'bg-rose-50 border-rose-100 text-rose-700'
                                      : task.priority === 'MEDIUM'
                                      ? 'bg-amber-50 border-amber-100 text-amber-700'
                                      : 'bg-slate-50 border-slate-200 text-slate-500'
                                  }`}
                                >
                                  {task.priority}
                                </span>

                                {/* Admin Action tools */}
                                {isAdmin && (
                                  <div className="flex items-center gap-1 opacity-0 group-hover/card:opacity-100 focus-within:opacity-100 transition-opacity">
                                    <button
                                      onClick={() => handleOpenEditModal(task)}
                                      className="p-1 text-slate-400 hover:text-primary-600 hover:bg-slate-50 rounded transition-colors"
                                      title="Edit Task Details"
                                      aria-label={`Edit task ${task.title}`}
                                    >
                                      <Edit2 className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteTask(task.id, task.title)}
                                      className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                      title="Delete Task"
                                      aria-label={`Delete task ${task.title}`}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Title and details */}
                              <div>
                                <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">
                                  {task.title}
                                </h4>
                                {task.description && (
                                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                    {task.description}
                                  </p>
                                )}
                              </div>

                              {/* Metadata footer */}
                              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                                {/* Due Date Badge */}
                                <div
                                  className={`text-[9px] font-bold flex items-center gap-1 ${
                                    isOverdue
                                      ? 'text-red-600 bg-red-50 border border-red-100 px-2 py-0.5 rounded-lg'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {isOverdue ? <AlertCircle className="h-3.5 w-3.5 shrink-0" /> : <Calendar className="h-3.5 w-3.5 shrink-0" />}
                                  <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                                </div>

                                {/* Assignee User avatar */}
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <div
                                    className="h-5 w-5 shrink-0 bg-slate-100 border border-slate-200 rounded-full flex items-center justify-center font-bold text-[8px] text-slate-500 uppercase"
                                    title={task.assignedTo?.name || 'Unassigned'}
                                  >
                                    {task.assignedTo ? task.assignedTo.name.charAt(0) : 'U'}
                                  </div>
                                  <span className="text-[9px] font-semibold text-slate-500 truncate max-w-[55px]" title={task.assignedTo?.name || 'Unassigned'}>
                                    {task.assignedTo ? task.assignedTo.name.split(' ')[0] : 'Unassigned'}
                                  </span>
                                </div>
                              </div>

                              {/* Card Transition Action Strips */}
                              {canMove && (
                                <div className="border-t border-slate-100 pt-2 flex items-center justify-between gap-1 mt-1">
                                  {/* Left Move Chevron */}
                                  {status !== 'TODO' ? (
                                    <button
                                      onClick={() => handleShiftStatus(task, 'PREV')}
                                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700"
                                      title="Shift Column Left"
                                      aria-label="Shift task left"
                                    >
                                      <ChevronLeft className="h-3.5 w-3.5" />
                                    </button>
                                  ) : (
                                    <div className="w-5.5"></div>
                                  )}

                                  {/* Select drop transition selector */}
                                  <select
                                    value={task.status}
                                    onChange={(e) => handleSelectStatus(task.id, e.target.value as TaskStatus)}
                                    className="flex-1 bg-slate-50 border border-slate-200/60 rounded text-[10px] font-bold text-slate-500 py-0.5 focus:outline-none cursor-pointer text-center"
                                    aria-label="Change task column status"
                                  >
                                    <option value="TODO">To Do</option>
                                    <option value="IN_PROGRESS">In Progress</option>
                                    <option value="IN_REVIEW">In Review</option>
                                    <option value="DONE">Done</option>
                                  </select>

                                  {/* Right Move Chevron */}
                                  {status !== 'DONE' ? (
                                    <button
                                      onClick={() => handleShiftStatus(task, 'NEXT')}
                                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700"
                                      title="Shift Column Right"
                                      aria-label="Shift task right"
                                    >
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                  ) : (
                                    <div className="w-5.5"></div>
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </section>

      </div>

      {/* CREATE TASK MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl border border-slate-100 max-w-md w-full p-6 md:p-8 animate-in fade-in-50 zoom-in-95 duration-200 relative">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              aria-label="Close dialog"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-xl font-extrabold text-slate-950 mb-1">Create Project Task</h2>
            <p className="text-xs text-slate-400 mb-5">Define task details and assign to teammates in this project roster list.</p>

            <form onSubmit={handleCreateTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Task Title
                </label>
                <input
                  type="text"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  onBlur={() => setCreateTitleTouched(true)}
                  placeholder="e.g. Map out REST API documentation"
                  className={`w-full px-3 py-2 border ${
                    createTitleTouched && !createTitle.trim()
                      ? 'border-rose-500 focus:ring-rose-500/10 focus:border-rose-500'
                      : 'border-slate-200 focus:border-primary-500 focus:ring-primary-500/10'
                  } rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 placeholder-slate-400 transition-all`}
                  maxLength={100}
                />
                {createTitleTouched && !createTitle.trim() && (
                  <span className="text-rose-500 text-xs mt-1.5 block font-medium">Task title is required.</span>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Description (Optional)
                </label>
                <textarea
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  placeholder="Add scope details or checklist requirements here..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10 placeholder-slate-400 transition-all min-h-[70px] resize-none"
                  maxLength={300}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Priority
                  </label>
                  <select
                    value={createPriority}
                    onChange={(e) => setCreatePriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none cursor-pointer focus:border-primary-500"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Status
                  </label>
                  <select
                    value={createStatus}
                    onChange={(e) => setCreateStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none cursor-pointer focus:border-primary-500"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={createDueDate}
                    onChange={(e) => setCreateDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-primary-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Assign Teammate
                  </label>
                  <select
                    value={createAssignedToId}
                    onChange={(e) => setCreateAssignedToId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none cursor-pointer focus:border-primary-500"
                  >
                    <option value="">Unassigned</option>
                    {teammates.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {createError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl p-3 text-center" role="alert">
                  {createError}
                </div>
              )}

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-100 mt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTaskMutation.isPending}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs shadow shadow-primary-500/10 transition-colors inline-flex items-center gap-1.5"
                >
                  {createTaskMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TASK DETAILS MODAL (Admin Only) */}
      {editingTask && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl border border-slate-100 max-w-md w-full p-6 md:p-8 animate-in fade-in-50 zoom-in-95 duration-250 relative">
            <button
              onClick={() => setEditingTask(null)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              aria-label="Close dialog"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-xl font-extrabold text-slate-950 mb-1">Edit Task Context</h2>
            <p className="text-xs text-slate-400 mb-5">Administrator details modification panel.</p>

            <form onSubmit={handleEditTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Task Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={() => setEditTitleTouched(true)}
                  placeholder="e.g. Map out REST API documentation"
                  className={`w-full px-3 py-2 border ${
                    editTitleTouched && !editTitle.trim()
                      ? 'border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-primary-500'
                  } rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 placeholder-slate-400 transition-all`}
                  maxLength={100}
                />
                {editTitleTouched && !editTitle.trim() && (
                  <span className="text-rose-500 text-xs mt-1.5 block font-medium">Task title is required.</span>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Description (Optional)
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Add scope details or checklist requirements here..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10 placeholder-slate-400 transition-all min-h-[70px] resize-none"
                  maxLength={300}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Priority
                  </label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none cursor-pointer focus:border-primary-500"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none cursor-pointer focus:border-primary-500"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-primary-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Assign Teammate
                  </label>
                  <select
                    value={editAssignedToId}
                    onChange={(e) => setEditAssignedToId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none cursor-pointer focus:border-primary-500"
                  >
                    <option value="">Unassigned</option>
                    {teammates.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {editError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl p-3 text-center" role="alert">
                  {editError}
                </div>
              )}

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-100 mt-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateTaskMutation.isPending}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs shadow shadow-primary-500/10 transition-colors inline-flex items-center gap-1.5"
                >
                  {updateTaskMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

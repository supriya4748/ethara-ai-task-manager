import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDashboardQuery } from '../hooks/useDashboard';
import {
  FolderGit,
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Clock,
  Search,
  Calendar,
  ChevronRight,
  TrendingUp,
  Award,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { data: stats, isLoading, error } = useDashboardQuery();
  const [memberSearch, setMemberSearch] = useState('');

  if (isLoading) {
    return (
      <div className="space-y-8 pb-10 animate-pulse">
        {/* 1. Welcoming Glassmorphic Header Skeleton */}
        <div className="bg-slate-800 rounded-3xl p-6 md:p-8 h-40 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="h-5 bg-slate-700/60 rounded-full w-40"></div>
            <div className="h-8 bg-slate-700/60 rounded-lg w-2/3"></div>
          </div>
          <div className="h-4 bg-slate-700/60 rounded-lg w-1/2"></div>
        </div>

        {/* 2. Core Metrics Cards Deck Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-white border border-slate-200 p-6 rounded-3xl h-32 flex flex-col justify-between shadow-sm">
              <div className="flex justify-between items-start">
                <div className="space-y-2 flex-1">
                  <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-8 bg-slate-200 rounded w-1/3"></div>
                </div>
                <div className="h-10 w-10 bg-slate-100 rounded-xl"></div>
              </div>
              <div className="h-3 bg-slate-200 rounded w-2/3"></div>
            </div>
          ))}
        </div>

        {/* 3. Mid-Section Charts & Activity Timeline Split Layout Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 7 Columns Skeleton */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 h-96 flex flex-col justify-between shadow-sm">
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-1/3"></div>
              <div className="h-3 bg-slate-200 rounded w-1/4"></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center py-4 flex-1">
              <div className="flex justify-center">
                <div className="h-28 w-28 bg-slate-100 rounded-full"></div>
              </div>
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-3 w-3 bg-slate-200 rounded-full"></div>
                    <div className="h-3 bg-slate-200 rounded w-20"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Columns Skeleton */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 h-96 flex flex-col justify-between shadow-sm">
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-1/3"></div>
              <div className="h-3 bg-slate-200 rounded w-1/4"></div>
            </div>
            <div className="space-y-4 flex-1 mt-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between gap-4">
                  <div className="h-10 w-10 bg-slate-100 rounded-xl"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                    <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 bg-slate-200 rounded w-12"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-3xl p-8 text-center max-w-lg mx-auto shadow-sm">
        <h3 className="font-bold text-xl">Analytics Connection Error</h3>
        <p className="text-sm mt-2">
          {(error as any)?.response?.data?.message || 'Failed to retrieve analytical workspace dashboard context.'}
        </p>
      </div>
    );
  }

  const {
    totalProjects,
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    taskStatusDistribution,
    taskPriorityDistribution,
    userTaskMetrics,
    recentTasks,
  } = stats;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const isOverdueAlert = overdueTasks > 0;

  // Q1: Custom SVG Donut calculations
  const donutData = [
    { key: 'DONE', label: 'Done', value: taskStatusDistribution.DONE, color: '#10b981' }, // Emerald-500
    { key: 'IN_PROGRESS', label: 'In Progress', value: taskStatusDistribution.IN_PROGRESS, color: '#3b82f6' }, // Blue-500
    { key: 'IN_REVIEW', label: 'In Review', value: taskStatusDistribution.IN_REVIEW, color: '#f59e0b' }, // Amber-500
    { key: 'TODO', label: 'To Do', value: taskStatusDistribution.TODO, color: '#64748b' }, // Slate-500
  ];

  let accumulatedLength = 0;
  const donutCircumference = 314.16; // 2 * Math.PI * r (r=50)

  const donutSegments = donutData.map((d) => {
    const percent = totalTasks > 0 ? (d.value / totalTasks) * 100 : 0;
    const strokeLength = (percent / 100) * donutCircumference;
    const strokeOffset = -accumulatedLength;
    accumulatedLength += strokeLength;
    return {
      ...d,
      percent,
      strokeLength,
      strokeOffset,
    };
  });

  // Q1: CSS Priority progress bar calculations
  const priorityData = [
    { key: 'HIGH', label: 'High Priority', value: taskPriorityDistribution.HIGH, color: 'bg-rose-500', barBg: 'bg-rose-100/50', textColor: 'text-rose-700' },
    { key: 'MEDIUM', label: 'Medium Priority', value: taskPriorityDistribution.MEDIUM, color: 'bg-amber-500', barBg: 'bg-amber-100/50', textColor: 'text-amber-700' },
    { key: 'LOW', label: 'Low Priority', value: taskPriorityDistribution.LOW, color: 'bg-slate-500', barBg: 'bg-slate-100/50', textColor: 'text-slate-600' },
  ];

  // Q2: Workload metrics list filtering
  const filteredWorkloads = userTaskMetrics.filter((u) =>
    u.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(memberSearch.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      
      {/* 1. Welcoming Glassmorphic Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl p-6 md:p-8 text-white border border-slate-700/30 shadow-md">
        <div className="absolute right-0 top-0 h-40 w-40 bg-primary-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute left-1/3 bottom-0 h-24 w-24 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md border border-white/10 text-primary-300 rounded-full text-xs font-bold uppercase tracking-wider">
            <TrendingUp className="h-3.5 w-3.5 text-primary-400" />
            Live Analytics Dashboard
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Welcome back, <span className="bg-gradient-to-r from-primary-400 to-emerald-400 bg-clip-text text-transparent">{currentUser?.name}</span>!
          </h1>
          <p className="text-slate-300 text-xs md:text-sm max-w-2xl leading-relaxed">
            {currentUser?.role === 'ADMIN'
              ? 'Administrator Mode: Reviewing platform-wide projects status, teammates workloads, and critical action markers.'
              : 'Workspace Scoped Mode: Auditing progress trends, pending task categories, and teammates collaborations in shared projects.'}
          </p>
        </div>
      </div>

      {/* 2. Core Metrics Cards Deck */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: Total Projects */}
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between group">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Total Projects</span>
            <h2 className="text-3xl font-black text-slate-900">{totalProjects}</h2>
            <p className="text-[10px] text-slate-400">Active workspaces</p>
          </div>
          <div className="h-12 w-12 bg-primary-50 border border-primary-100 rounded-2xl flex items-center justify-center text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white">
            <FolderGit className="h-6 w-6" />
          </div>
        </div>

        {/* Card 2: Total Tasks */}
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between group">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Workspace Tasks</span>
            <h2 className="text-3xl font-black text-slate-900">{totalTasks}</h2>
            <p className="text-[10px] text-slate-400">{pendingTasks} pending backlog</p>
          </div>
          <div className="h-12 w-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
            <ClipboardList className="h-6 w-6" />
          </div>
        </div>

        {/* Card 3: Completion Progress */}
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Completion Rate</span>
              <h2 className="text-3xl font-black text-slate-900">{completionRate}%</h2>
            </div>
            <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/55">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${completionRate}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wider">
              <span>{completedTasks} Done</span>
              <span>{totalTasks} Total</span>
            </div>
          </div>
        </div>

        {/* Card 4: Overdue Alarm Marker */}
        <div
          className={`border p-6 rounded-3xl shadow-sm transition-all duration-300 flex items-center justify-between group ${
            isOverdueAlert
              ? 'bg-rose-50 border-rose-200 hover:shadow-md hover:bg-rose-100/35'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="space-y-1">
            <span className={`text-xs font-bold uppercase tracking-wider ${isOverdueAlert ? 'text-rose-700' : 'text-slate-400'}`}>
              Overdue Tasks
            </span>
            <h2 className={`text-3xl font-black ${isOverdueAlert ? 'text-rose-800' : 'text-slate-900'}`}>{overdueTasks}</h2>
            <p className="text-[10px] text-slate-400">Requires attention</p>
          </div>
          <div
            className={`h-12 w-12 rounded-2xl flex items-center justify-center border transition-all ${
              isOverdueAlert
                ? 'bg-rose-100 border-rose-200 text-rose-700 group-hover:bg-rose-600 group-hover:text-white'
                : 'bg-slate-50 border-slate-100 text-slate-400'
            }`}
          >
            {isOverdueAlert ? <AlertCircle className="h-6 w-6 animate-pulse" /> : <Clock className="h-6 w-6" />}
          </div>
        </div>

      </div>

      {/* 3. Mid-Section Charts & Activity Timeline Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left 7 Columns: Dual-Visual Analytics Breakdowns */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-8 flex flex-col justify-between">
          
          <div>
            <h3 className="text-base font-bold text-slate-900">Task Categories Breakdown</h3>
            <p className="text-xs text-slate-400 mt-0.5">Categorized breakdown of priorities and column-states.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center py-2">
            
            {/* Q1: Status Distribution Custom SVG Donut Chart */}
            <div className="flex flex-col items-center space-y-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Status Allocation</span>
              <div className="relative h-32 w-32 flex items-center justify-center">
                <svg width="120" height="120" viewBox="0 0 120 120" className="transform -rotate-90">
                  {/* Outer Background ring */}
                  <circle cx="60" cy="60" r="50" fill="transparent" stroke="#f1f5f9" strokeWidth="10" />
                  
                  {totalTasks === 0 ? (
                    // Default grey circular ring when zero tasks exist
                    <circle cx="60" cy="60" r="50" fill="transparent" stroke="#cbd5e1" strokeWidth="10" />
                  ) : (
                    donutSegments.map((seg, idx) => (
                      <circle
                        key={idx}
                        cx="60"
                        cy="60"
                        r="50"
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="10"
                        strokeDasharray={`${seg.strokeLength} ${donutCircumference}`}
                        strokeDashoffset={seg.strokeOffset}
                        className="transition-all duration-700 ease-in-out"
                      />
                    ))
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-black text-slate-900">{totalTasks}</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Total Tasks</span>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px] font-bold text-slate-500 w-full px-2">
                {donutSegments.map((seg) => (
                  <div key={seg.key} className="flex items-center gap-1.5 justify-start truncate">
                    <span className="h-2 w-2 rounded-full shrink-0 animate-in" style={{ backgroundColor: seg.color }}></span>
                    <span className="truncate">{seg.label}:</span>
                    <span className="text-slate-800 ml-auto font-black">{seg.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Q1: Priority Breakdown Custom CSS-based analytics bar */}
            <div className="flex flex-col space-y-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide text-center sm:text-left">
                Priority Allocation
              </span>
              <div className="space-y-4.5">
                {priorityData.map((item) => {
                  const percentVal = totalTasks > 0 ? Math.round((item.value / totalTasks) * 100) : 0;
                  
                  return (
                    <div key={item.key} className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-bold text-slate-600">
                        <span>{item.label}</span>
                        <span className={item.textColor}>{item.value} ({percentVal}%)</span>
                      </div>
                      <div className={`w-full ${item.barBg} rounded-full h-3.5 p-0.5 border border-slate-100`}>
                        <div
                          className={`${item.color} h-full rounded-full transition-all duration-1000 ease-out`}
                          style={{ width: `${percentVal}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {totalTasks === 0 && (
                <div className="text-[10px] text-center text-slate-400 border border-dashed border-slate-200 rounded-xl p-3">
                  No active priorities database.
                </div>
              )}
            </div>

          </div>

          <div className="border-t border-slate-100 pt-4 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-[10px] text-slate-400 flex items-start gap-2">
            <Award className="h-4 w-4 text-primary-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Recruiter Demo Metric Analytics</strong>: Status allocate ring uses calculated circular stroke paths, while priority weights display relative bar density calculations dynamically.
            </p>
          </div>

        </div>

        {/* Right 5 Columns: Chronological Workspace Activity Timeline */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6 flex flex-col justify-between">
          
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Board Activity</h3>
            <p className="text-xs text-slate-400 mt-0.5">Latest 5 tasks created or updated in workspaces.</p>
          </div>

          <div className="flex-1 mt-4 space-y-4 relative pl-4 border-l border-slate-100 py-1">
            {recentTasks.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No recent activity logged yet.
              </div>
            ) : (
              recentTasks.map((task) => (
                <div key={task.id} className="relative space-y-1 group">
                  {/* Timeline point */}
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary-500 group-hover:bg-primary-600 transition-colors shadow-sm"></span>
                  
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-wider">
                      {task.project.name}
                    </span>
                    <span className="text-[9px] font-medium text-slate-400 flex items-center gap-1">
                      <Calendar className="h-3 w-3 shrink-0" />
                      {new Date(task.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-800 leading-snug group-hover:text-primary-600 transition-colors truncate max-w-[250px]">
                    {task.title}
                  </h4>

                  <p className="text-[10px] text-slate-400 flex items-center gap-1 truncate leading-none">
                    Assignee: <strong className="text-slate-600 font-semibold">{task.assignedTo?.name || 'Unassigned'}</strong>
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs text-slate-500 flex items-center justify-between">
            <span className="font-semibold text-slate-700">Audit Project Board</span>
            <button
              onClick={() => window.location.href = '/projects'}
              className="text-xs font-bold text-primary-600 hover:text-primary-700 inline-flex items-center gap-0.5"
            >
              Go to Projects
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

        </div>

      </div>

      {/* 4. Q2: Team Workload & Task Allocation Table (Scoped) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
        
        {/* Table Header controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Teammate Workload Analytics</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {currentUser?.role === 'ADMIN'
                ? 'Global roster: Showing active task backlogs and deadlines status across all registered platform users.'
                : 'Project shared roster: Workloads restricted only to users sharing project workspaces with you.'}
            </p>
          </div>

          {/*Search controls */}
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Search member by name..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-primary-500 transition-colors"
            />
          </div>
        </div>

        {/* Workloads Table View */}
        <div className="overflow-x-auto border border-slate-100 rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4.5">Teammate</th>
                <th className="py-3.5 px-4.5">Role Type</th>
                <th className="py-3.5 px-4.5 text-center">Total Assigned</th>
                <th className="py-3.5 px-4.5 text-center">Pending Tasks</th>
                <th className="py-3.5 px-4.5 text-center text-emerald-600">Completed</th>
                <th className="py-3.5 px-4.5 text-center text-rose-600">Overdue Tasks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredWorkloads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs font-medium">
                    No matching teammates found.
                  </td>
                </tr>
              ) : (
                filteredWorkloads.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4.5 px-4.5">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center font-bold text-slate-500 uppercase shrink-0">
                          {member.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-800 truncate">{member.name}</h4>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4.5 px-4.5">
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          member.role === 'ADMIN'
                            ? 'bg-primary-50 border-primary-100 text-primary-700'
                            : 'bg-slate-100 border-slate-200 text-slate-500'
                        }`}
                      >
                        {member.role}
                      </span>
                    </td>
                    <td className="py-4.5 px-4.5 text-center font-bold text-slate-800">{member.tasksCount}</td>
                    <td className="py-4.5 px-4.5 text-center">
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${member.pendingCount > 0 ? 'bg-slate-100 text-slate-700 font-semibold' : 'text-slate-400'}`}>
                        {member.pendingCount}
                      </span>
                    </td>
                    <td className="py-4.5 px-4.5 text-center font-bold text-emerald-600">{member.completedCount}</td>
                    <td className="py-4.5 px-4.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                          member.overdueCount > 0
                            ? 'bg-rose-50 border border-rose-100 text-rose-700 font-extrabold animate-pulse'
                            : 'text-slate-400'
                        }`}
                      >
                        {member.overdueCount}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
};

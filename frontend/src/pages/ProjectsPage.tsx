import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import {
  useProjectsQuery,
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useUpdateProjectMutation,
} from '../hooks/useProjects';
import { FolderGit, Plus, Trash2, Edit2, Loader2, ArrowRight, X } from 'lucide-react';

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  
  const { data: projects, isLoading, error } = useProjectsQuery();
  const createProjectMutation = useCreateProjectMutation();
  const deleteProjectMutation = useDeleteProjectMutation();
  const updateProjectMutation = useUpdateProjectMutation();

  // Modal / Form state handlers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<{ id: string; name: string; description: string } | null>(null);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [formError, setFormError] = useState('');

  const isAdmin = user?.role === 'ADMIN';

  const handleOpenCreateModal = () => {
    setEditingProject(null);
    setName('');
    setDescription('');
    setNameTouched(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (project: any) => {
    setEditingProject({
      id: project.id,
      name: project.name,
      description: project.description || '',
    });
    setName(project.name);
    setDescription(project.description || '');
    setNameTouched(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setNameTouched(true);

    if (!name.trim()) {
      setFormError('Project name is required.');
      showToast('Please specify a project name.', 'warning');
      return;
    }

    try {
      if (editingProject) {
        await updateProjectMutation.mutateAsync({
          id: editingProject.id,
          data: { name, description },
        });
        showToast('Project updated successfully!', 'success');
      } else {
        await createProjectMutation.mutateAsync({ name, description });
        showToast('Project launched successfully!', 'success');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Something went wrong. Please try again.';
      setFormError(msg);
      showToast(msg, 'error');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you absolutely sure you want to delete project "${name}"? This action is irreversible.`)) {
      try {
        await deleteProjectMutation.mutateAsync(id);
        showToast(`Project "${name}" deleted successfully!`, 'success');
      } catch (err: any) {
        const msg = err.response?.data?.message || 'Failed to delete project.';
        showToast(msg, 'error');
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <FolderGit className="h-8 w-8 text-primary-500" />
            Projects Workspace
          </h1>
          <p className="text-slate-500 mt-1">
            {isAdmin 
              ? 'Administrator dashboard: manage all platform projects, descriptions, and membership rosters.' 
              : 'Collaborator workspace: view tasks and resources for projects assigned to you.'}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/10 hover:shadow-primary-500/25 transition-all duration-200"
            aria-label="Create New Project"
          >
            <Plus className="h-5 w-5" />
            Create Project
          </button>
        )}
      </header>

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm animate-pulse space-y-5">
              <div className="h-6 bg-slate-200 rounded-lg w-2/3"></div>
              <div className="space-y-2">
                <div className="h-4 bg-slate-200 rounded-lg w-full"></div>
                <div className="h-4 bg-slate-200 rounded-lg w-5/6"></div>
              </div>
              <div className="border-t border-slate-100 pt-4 flex justify-between items-center">
                <div className="h-4 bg-slate-200 rounded-lg w-1/3"></div>
                <div className="h-4 bg-slate-200 rounded-lg w-1/4"></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error States */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-5 text-center" role="alert">
          <h3 className="font-semibold text-lg">Failed to Load Projects</h3>
          <p className="text-sm mt-1">{(error as any).response?.data?.message || 'Database link error. Please check backend connection.'}</p>
        </div>
      )}

      {/* Empty States */}
      {!isLoading && !error && projects?.length === 0 && (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-16 text-center shadow-sm max-w-xl mx-auto space-y-6">
          <div className="mx-auto w-20 h-20 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400">
            <FolderGit className="h-10 w-10 text-primary-400" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-800">No Projects Found</h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto leading-relaxed">
              {isAdmin 
                ? 'Get started by creating your very first team project workspace where you can coordinate assignments and track analytics.' 
                : 'You have not been added to any team workspace memberships yet. Contact your system administrator to get added.'}
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-5 py-3 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/10 transition-all hover:scale-[1.02]"
              aria-label="Create First Project"
            >
              <Plus className="h-5 w-5" />
              Create First Project
            </button>
          )}
        </div>
      )}

      {/* Projects Grid */}
      {!isLoading && !error && projects && projects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <section
              key={project.id}
              className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:border-primary-500/20 transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {/* Card Title */}
                <div className="flex justify-between items-start gap-2 mb-3">
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary-600 transition-colors line-clamp-1">
                    {project.name}
                  </h3>
                  
                  {isAdmin && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                      <button
                        onClick={() => handleOpenEditModal(project)}
                        className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-slate-50 rounded-lg transition-colors"
                        title="Edit Project"
                        aria-label={`Edit details for ${project.name}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(project.id, project.name)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Project"
                        aria-label={`Delete project ${project.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Description */}
                <p className="text-slate-500 text-sm mb-6 line-clamp-2 leading-relaxed min-h-[40px]">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              {/* Card Footer Details */}
              <div className="border-t border-slate-100 pt-4 mt-4 space-y-4">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Owner: <strong className="text-slate-600 font-semibold">{project.owner.name}</strong></span>
                  <span>Joined: {new Date(project.createdAt).toLocaleDateString()}</span>
                </div>

                <div className="flex justify-between items-center">
                  <div className="flex gap-3 text-xs font-semibold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                    <span>👥 {project._count?.members || 0} Members</span>
                    <span>📋 {project._count?.tasks || 0} Tasks</span>
                  </div>

                  <button
                    onClick={() => navigate(`/projects/${project.id}`)}
                    className="inline-flex items-center gap-1 text-sm font-bold text-primary-600 hover:text-primary-700 transition-colors"
                    aria-label={`Open workspace for ${project.name}`}
                  >
                    Manage
                    <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

            </section>
          ))}
        </div>
      )}

      {/* Creation / Editing Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 md:p-8 animate-in fade-in-50 zoom-in-95 duration-200 relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              aria-label="Close dialog"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">
              {editingProject ? 'Modify Project Metadata' : 'Launch New Project'}
            </h2>
            <p className="text-slate-500 text-sm mb-6">
              {editingProject 
                ? 'Update project details. Members will see changes instantly.' 
                : 'Define project parameters. As creator, you will automatically be added as the owner.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Project Title
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setNameTouched(true)}
                  placeholder="e.g. Ethara AI Dashboard Integration"
                  className={`w-full px-4 py-3 rounded-xl border ${
                    nameTouched && !name.trim() 
                      ? 'border-rose-500 focus:ring-rose-500/10 focus:border-rose-500' 
                      : 'border-slate-200 focus:border-primary-500 focus:ring-primary-500/10'
                  } text-slate-900 focus:outline-none focus:ring-2 placeholder-slate-400 transition-all`}
                  maxLength={50}
                  disabled={createProjectMutation.isPending || updateProjectMutation.isPending}
                />
                {nameTouched && !name.trim() && (
                  <span className="text-rose-500 text-xs mt-1.5 block">Project name is required.</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summarize objectives, requirements, or core targets of this team workspace..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10 placeholder-slate-400 transition-all min-h-[100px] resize-none"
                  maxLength={250}
                  disabled={createProjectMutation.isPending || updateProjectMutation.isPending}
                />
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl p-3" role="alert">
                  {formError}
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createProjectMutation.isPending || updateProjectMutation.isPending}
                  className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl text-sm shadow-md shadow-primary-500/10 transition-colors inline-flex items-center gap-2"
                >
                  {(createProjectMutation.isPending || updateProjectMutation.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {editingProject ? 'Save Changes' : 'Create Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

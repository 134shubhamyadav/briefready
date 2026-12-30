import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { projectService } from '../services/projectService';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await projectService.list();
      setProjects(data);
    } catch (err) {
      setError(err.message || 'Could not load saved project briefs.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const addProject = useCallback(async (project) => {
    const created = await projectService.create(project);
    setProjects((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    return created;
  }, []);

  const updateProject = useCallback(async (id, patch) => {
    const updated = await projectService.update(id, patch);
    if (updated) {
      setProjects((prev) =>
        prev
          .map((p) => (p.id === id ? updated : p))
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      );
    }
    return updated;
  }, []);

  const deleteProject = useCallback(async (id) => {
    await projectService.remove(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const bulkUpdate = useCallback(async (ids, patch) => {
    const nextList = await projectService.bulkUpdate(ids, patch);
    setProjects(nextList);
    return nextList;
  }, []);

  const bulkRemove = useCallback(async (ids) => {
    const nextList = await projectService.bulkRemove(ids);
    setProjects(nextList);
    return nextList;
  }, []);

  const importBackup = useCallback(async (incomingProjects) => {
    const res = await projectService.importBackup(incomingProjects);
    setProjects(res.projects);
    return res.importedCount;
  }, []);

  const duplicateProject = useCallback(async (id) => {
    const copy = await projectService.duplicate(id);
    if (copy) {
      setProjects((prev) => [copy, ...prev]);
    }
    return copy;
  }, []);

  const getProjectById = useCallback(
    (id) => projects.find((p) => p.id === id) || null,
    [projects]
  );

  return (
    <ProjectContext.Provider
      value={{
        projects,
        isLoading,
        error,
        loadProjects,
        addProject,
        updateProject,
        deleteProject,
        bulkUpdate,
        bulkRemove,
        importBackup,
        duplicateProject,
        getProjectById,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProjects must be used within ProjectProvider');
  return ctx;
}

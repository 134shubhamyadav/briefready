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

  const duplicateProject = useCallback(async (id) => {
    const copy = await projectService.duplicate(id);
    if (copy) {
      setProjects((prev) => [copy, ...prev]);
    }
    return copy;
  }, []);

  const resetDemoData = useCallback(async () => {
    const seeded = await projectService.resetDemoData();
    setProjects(seeded);
    return seeded;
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
        duplicateProject,
        resetDemoData,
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

import { API_ENDPOINTS, APP_CONFIG } from '../constants/config';
import { apiRequest, simulateDelay } from './apiClient';
import { createSeedProjects } from './mockData';

function readStorage() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKey);
    if (!raw) {
      const seeded = createSeedProjects();
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return createSeedProjects();
  }
}

function writeStorage(projects) {
  try {
    localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(projects));
  } catch {
    // Storage quota or restricted browser context
  }
}

/**
 * Project persistence layer.
 * Demo Mode uses localStorage to simulate SQLite storage.
 * Production Mode calls FastAPI REST endpoints defined in API_ENDPOINTS.
 */
export const projectService = {
  async list() {
    if (!APP_CONFIG.useMockApi) {
      return apiRequest(API_ENDPOINTS.projects);
    }
    await simulateDelay(180);
    const items = readStorage();
    return [...items].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async getById(id) {
    if (!APP_CONFIG.useMockApi) {
      return apiRequest(API_ENDPOINTS.projectById(id));
    }
    await simulateDelay(120);
    const items = readStorage();
    return items.find((p) => p.id === id) || null;
  },

  async create(project) {
    if (!APP_CONFIG.useMockApi) {
      return apiRequest(API_ENDPOINTS.projects, {
        method: 'POST',
        body: project,
      });
    }
    await simulateDelay(200);
    const items = readStorage();
    const updated = [project, ...items];
    writeStorage(updated);
    return project;
  },

  async update(id, patch) {
    if (!APP_CONFIG.useMockApi) {
      return apiRequest(API_ENDPOINTS.projectById(id), {
        method: 'PATCH',
        body: patch,
      });
    }
    const items = readStorage();
    const index = items.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const nextProject = {
      ...items[index],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const nextItems = [...items];
    nextItems[index] = nextProject;
    writeStorage(nextItems);
    return nextProject;
  },

  async remove(id) {
    if (!APP_CONFIG.useMockApi) {
      return apiRequest(API_ENDPOINTS.projectById(id), {
        method: 'DELETE',
      });
    }
    await simulateDelay(140);
    const items = readStorage();
    const nextItems = items.filter((p) => p.id !== id);
    writeStorage(nextItems);
    return { deleted: true, id };
  },

  async duplicate(id) {
    const items = await this.list();
    const original = items.find((p) => p.id === id);
    if (!original) return null;
    const now = new Date().toISOString();
    const copy = {
      ...original,
      id: `proj_${Math.random().toString(36).slice(2, 9)}`,
      title: `${original.title} (Copy)`,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    return this.create(copy);
  },

  async resetDemoData() {
    if (!APP_CONFIG.useMockApi) {
      throw new Error('Reset is only available in Demo Mode.');
    }
    await simulateDelay(200);
    const seeded = createSeedProjects();
    writeStorage(seeded);
    return seeded;
  },
};

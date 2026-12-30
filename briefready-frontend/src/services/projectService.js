import { APP_CONFIG } from '../constants/config';

function isLegacyDemoProject(item) {
  return typeof item?.id === 'string' && item.id.startsWith('proj_seed_');
}

function readStorage() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((p) => p && !isLegacyDemoProject(p)) : [];
    }

    // One-time migration from v2: keep only real user-created briefs, drop old seeded demo data
    const legacyRaw = localStorage.getItem(APP_CONFIG.legacyStorageKey);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      const userOnly = Array.isArray(legacyParsed)
        ? legacyParsed.filter((p) => p && typeof p.id === 'string' && !isLegacyDemoProject(p))
        : [];
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(userOnly));
      return userOnly;
    }

    return [];
  } catch {
    return [];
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
 * Starts clean with zero hardcoded/demo data. All briefs persist in browser localStorage.
 */
export const projectService = {
  async list() {
    const items = readStorage();
    return [...items].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async getById(id) {
    const items = readStorage();
    return items.find((p) => p.id === id) || null;
  },

  async create(project) {
    const items = readStorage();
    const updated = [project, ...items.filter((p) => p.id !== project.id)];
    writeStorage(updated);
    return project;
  },

  async update(id, patch) {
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
};

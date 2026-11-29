// Web Storage yönetimi (localStorage ve sessionStorage)
const KEYS = {
  SAVED_IDEAS: 'fikir_panosu_saved_ideas',
  SETTINGS: 'fikir_panosu_settings',
  FILTERS: 'fikir_panosu_session_filters',
};

const DEFAULT_SETTINGS = {
  username: 'Osman Uğuz',
  theme: 'light',
  apiSource: 'jsonplaceholder',
};

const DEFAULT_FILTERS = {
  search: '',
  authorId: 'all',
};

export const getSavedIds = () => {
  try {
    const raw = localStorage.getItem(KEYS.SAVED_IDEAS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveSavedIds = (ids) => {
  localStorage.setItem(KEYS.SAVED_IDEAS, JSON.stringify([...new Set(ids)]));
};

export const getSettings = () => {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    const parsed = raw ? JSON.parse(raw) : {};
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
};

export const saveSettings = (settings) => {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify({ ...DEFAULT_SETTINGS, ...settings }));
};

export const getSessionFilters = () => {
  try {
    const raw = sessionStorage.getItem(KEYS.FILTERS);
    const parsed = raw ? JSON.parse(raw) : {};
    return { ...DEFAULT_FILTERS, ...parsed };
  } catch {
    return { ...DEFAULT_FILTERS };
  }
};

export const saveSessionFilters = (filters) => {
  sessionStorage.setItem(KEYS.FILTERS, JSON.stringify({ ...DEFAULT_FILTERS, ...filters }));
};

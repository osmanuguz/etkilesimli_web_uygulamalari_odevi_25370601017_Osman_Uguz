// Fikir Panosu - Ana Modül (ES6+)
// Hazırlayan: Osman Uğuz (25370601017)

import {
  setApiSource,
  getApiSource,
  fetchInitialData,
  fetchCommentsByIdeaId,
  createIdeaRequest,
  updateIdeaRequest,
  deleteIdeaRequest,
} from './api.js';
import {
  getSavedIds,
  saveSavedIds,
  getSettings,
  saveSettings,
  getSessionFilters,
  saveSessionFilters,
} from './storage.js';
import { validateIdeaForm, updateCharCounter } from './validation.js';
import { createIdeaCardElement, renderCommentsAccordion, showToast } from './ui.js';

const PAGE_SIZE = 9;

// Uygulama Durumu (State)
const state = {
  ideas: [],
  users: [],
  savedIds: getSavedIds(),
  settings: getSettings(),
  filters: getSessionFilters(),
  visibleCount: PAGE_SIZE,
  activeModalIdeaId: null,
  pendingDeleteId: null,
  localOnlyIds: new Set(),
};

// DOM Referansları
const dom = {
  headerGreeting: document.getElementById('headerGreeting'),
  menuToggle: document.getElementById('menuToggle'),
  mainNav: document.getElementById('mainNav'),
  navTabs: document.querySelectorAll('.nav-tab'),
  sections: document.querySelectorAll('.page-section'),
  savedCountBadge: document.getElementById('savedCountBadge'),
  apiStatusPill: document.getElementById('apiStatusPill'),

  // Akış
  searchInput: document.getElementById('searchInput'),
  authorFilter: document.getElementById('authorFilter'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  loadingIndicator: document.getElementById('loadingIndicator'),
  errorBox: document.getElementById('errorBox'),
  errorMessage: document.getElementById('errorMessage'),
  retryFetchBtn: document.getElementById('retryFetchBtn'),
  emptyFeedBox: document.getElementById('emptyFeedBox'),
  ideasGrid: document.getElementById('ideasGrid'),
  paginationBar: document.getElementById('paginationBar'),
  paginationInfo: document.getElementById('paginationInfo'),
  loadMoreBtn: document.getElementById('loadMoreBtn'),

  // Form
  formHeading: document.getElementById('formHeading'),
  cancelEditBtn: document.getElementById('cancelEditBtn'),
  ideaForm: document.getElementById('ideaForm'),
  editingIdeaId: document.getElementById('editingIdeaId'),
  ideaTitle: document.getElementById('ideaTitle'),
  ideaBody: document.getElementById('ideaBody'),
  bodyCharCounter: document.getElementById('bodyCharCounter'),
  ideaAuthor: document.getElementById('ideaAuthor'),
  acceptRules: document.getElementById('acceptRules'),
  submitIdeaBtn: document.getElementById('submitIdeaBtn'),
  resetFormBtn: document.getElementById('resetFormBtn'),
  errors: {
    title: document.getElementById('titleError'),
    body: document.getElementById('bodyError'),
    author: document.getElementById('authorError'),
    category: document.getElementById('categoryError'),
    rules: document.getElementById('rulesError'),
  },

  // Kaydedilenler
  savedGrid: document.getElementById('savedGrid'),
  emptySavedBox: document.getElementById('emptySavedBox'),
  goToFeedBtn: document.getElementById('goToFeedBtn'),

  // Ayarlar
  settingsForm: document.getElementById('settingsForm'),
  usernameInput: document.getElementById('usernameInput'),
  darkThemeToggle: document.getElementById('darkThemeToggle'),
  apiSourceSelect: document.getElementById('apiSourceSelect'),

  // Detay Modalı
  ideaModal: document.getElementById('ideaModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  modalCategory: document.getElementById('modalCategory'),
  modalTitle: document.getElementById('modalTitle'),
  modalAuthorName: document.getElementById('modalAuthorName'),
  modalAuthorMeta: document.getElementById('modalAuthorMeta'),
  modalBodyText: document.getElementById('modalBodyText'),
  modalSaveBtn: document.getElementById('modalSaveBtn'),
  modalCommentCount: document.getElementById('modalCommentCount'),
  modalCommentsLoading: document.getElementById('modalCommentsLoading'),
  modalCommentsError: document.getElementById('modalCommentsError'),
  modalCommentsAccordion: document.getElementById('modalCommentsAccordion'),

  // Silme Onay Modalı
  confirmModal: document.getElementById('confirmModal'),
  closeConfirmBtn: document.getElementById('closeConfirmBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
};

// Yardımcılar
const getUserById = (userId) =>
  state.users.find((u) => Number(u.id) === Number(userId)) || {
    name: 'Anonim Yazar',
    email: 'bilgi@fikirpanosu.local',
    company: { name: 'Bağımsız' },
  };

const applySettingsToUI = () => {
  const { username, theme, apiSource } = state.settings;
  document.documentElement.dataset.theme = theme;
  dom.headerGreeting.textContent = `Hoş geldin, ${username || 'Misafir'}`;
  dom.usernameInput.value = username;
  dom.darkThemeToggle.checked = theme === 'dark';
  dom.apiSourceSelect.value = apiSource;
  setApiSource(apiSource);
  dom.apiStatusPill.textContent =
    apiSource === 'jsonserver' ? 'Kaynak: Yerel json-server' : 'Kaynak: JSONPlaceholder';
};

const switchTab = (tabName) => {
  dom.navTabs.forEach((tab) => {
    const active = tab.dataset.tab === tabName;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  dom.sections.forEach((sec) => {
    sec.classList.toggle('is-active', sec.id === `section-${tabName}`);
  });

  // Mobil menüyü kapat
  dom.mainNav.classList.remove('is-open');
  dom.menuToggle.setAttribute('aria-expanded', 'false');

  if (tabName === 'saved') {
    renderSavedIdeas();
  }
};

const populateAuthorSelects = () => {
  const buildOptions = (selectEl, defaultLabel, defaultValue) => {
    selectEl.replaceChildren();
    const firstOpt = document.createElement('option');
    firstOpt.value = defaultValue;
    firstOpt.textContent = defaultLabel;
    selectEl.append(firstOpt);

    state.users.forEach(({ id, name }) => {
      const option = document.createElement('option');
      option.value = String(id);
      option.textContent = name;
      selectEl.append(option);
    });
  };

  buildOptions(dom.authorFilter, 'Tüm Yazarlar', 'all');
  buildOptions(dom.ideaAuthor, 'Yazar seçiniz...', '');

  dom.authorFilter.value = state.filters.authorId;
  dom.searchInput.value = state.filters.search;
};

const getFilteredIdeas = () => {
  const query = state.filters.search.trim().toLowerCase();
  const { authorId } = state.filters;

  return state.ideas.filter((idea) => {
    const matchesSearch = !query || idea.title.toLowerCase().includes(query);
    const matchesAuthor = authorId === 'all' || Number(idea.userId) === Number(authorId);
    return matchesSearch && matchesAuthor;
  });
};

const updateSavedBadge = () => {
  dom.savedCountBadge.textContent = String(state.savedIds.length);
};

const renderFeed = () => {
  const filtered = getFilteredIdeas();
  dom.ideasGrid.replaceChildren();

  if (!filtered.length) {
    dom.emptyFeedBox.classList.remove('is-hidden');
    dom.paginationBar.classList.add('is-hidden');
    return;
  }

  dom.emptyFeedBox.classList.add('is-hidden');
  const slice = filtered.slice(0, state.visibleCount);

  slice.forEach((idea) => {
    const author = getUserById(idea.userId);
    const isSaved = state.savedIds.includes(idea.id);
    const card = createIdeaCardElement(idea, author.name, isSaved, 'feed');
    dom.ideasGrid.append(card);
  });

  // Daha Fazla Yükle (Sayfalama)
  if (filtered.length > PAGE_SIZE) {
    dom.paginationBar.classList.remove('is-hidden');
    dom.paginationInfo.textContent = `${slice.length} / ${filtered.length} fikir gösteriliyor`;
    dom.loadMoreBtn.classList.toggle('is-hidden', slice.length >= filtered.length);
  } else {
    dom.paginationBar.classList.add('is-hidden');
  }
};

const renderSavedIdeas = () => {
  const savedList = state.ideas.filter((idea) => state.savedIds.includes(idea.id));
  dom.savedGrid.replaceChildren();

  if (!savedList.length) {
    dom.emptySavedBox.classList.remove('is-hidden');
    return;
  }

  dom.emptySavedBox.classList.add('is-hidden');
  savedList.forEach((idea) => {
    const author = getUserById(idea.userId);
    const card = createIdeaCardElement(idea, author.name, true, 'saved');
    dom.savedGrid.append(card);
  });
};

// Veri Yükleme (GET)
const loadInitialData = async () => {
  dom.loadingIndicator.classList.remove('is-hidden');
  dom.errorBox.classList.add('is-hidden');
  dom.emptyFeedBox.classList.add('is-hidden');
  dom.ideasGrid.replaceChildren();

  try {
    const { ideas, users } = await fetchInitialData();
    state.ideas = ideas;
    state.users = users;
    state.visibleCount = PAGE_SIZE;

    populateAuthorSelects();
    updateSavedBadge();
    renderFeed();
    renderSavedIdeas();
  } catch (error) {
    console.error('Veri yükleme hatası:', error);
    dom.errorMessage.textContent = 'Fikirler yüklenemedi, lütfen tekrar deneyin.';
    dom.errorBox.classList.remove('is-hidden');
  } finally {
    dom.loadingIndicator.classList.add('is-hidden');
  }
};

// Detay Modalı & Yorumlar (GET /posts/{id}/comments)
const openIdeaModal = async (ideaId) => {
  const idea = state.ideas.find((item) => Number(item.id) === Number(ideaId));
  if (!idea) return;

  state.activeModalIdeaId = idea.id;
  const author = getUserById(idea.userId);

  dom.modalCategory.textContent = idea.category || 'Genel';
  dom.modalTitle.textContent = idea.title;
  dom.modalAuthorName.textContent = author.name;
  dom.modalAuthorMeta.textContent = `${author.email} • ${author.company?.name || 'Bağımsız'}`;
  dom.modalBodyText.textContent = idea.body;

  const isSaved = state.savedIds.includes(idea.id);
  dom.modalSaveBtn.textContent = isSaved ? 'Kaydedilenlerden Çıkar' : 'Kaydet';
  dom.modalSaveBtn.className = isSaved ? 'btn btn-saved' : 'btn btn-primary';

  dom.modalCommentsAccordion.replaceChildren();
  dom.modalCommentsError.classList.add('is-hidden');
  dom.modalCommentCount.textContent = '0';
  dom.ideaModal.classList.remove('is-hidden');

  if (state.localOnlyIds.has(idea.id) && getApiSource() === 'jsonplaceholder') {
    renderCommentsAccordion(dom.modalCommentsAccordion, []);
    return;
  }

  dom.modalCommentsLoading.classList.remove('is-hidden');
  try {
    const comments = await fetchCommentsByIdeaId(idea.id);
    dom.modalCommentCount.textContent = String(comments.length);
    renderCommentsAccordion(dom.modalCommentsAccordion, comments);
  } catch (error) {
    console.error('Yorum yükleme hatası:', error);
    dom.modalCommentsError.textContent = 'Yorumlar yüklenemedi, lütfen tekrar deneyin.';
    dom.modalCommentsError.classList.remove('is-hidden');
  } finally {
    dom.modalCommentsLoading.classList.add('is-hidden');
  }
};

const closeIdeaModal = () => {
  dom.ideaModal.classList.add('is-hidden');
  state.activeModalIdeaId = null;
};

// Kaydetme / Çıkarma
const toggleSaveIdea = (ideaId) => {
  const id = Number(ideaId);
  const exists = state.savedIds.includes(id);

  state.savedIds = exists
    ? state.savedIds.filter((savedId) => savedId !== id)
    : [...state.savedIds, id];

  saveSavedIds(state.savedIds);
  updateSavedBadge();
  renderFeed();
  renderSavedIdeas();

  if (state.activeModalIdeaId === id) {
    const nowSaved = state.savedIds.includes(id);
    dom.modalSaveBtn.textContent = nowSaved ? 'Kaydedilenlerden Çıkar' : 'Kaydet';
    dom.modalSaveBtn.className = nowSaved ? 'btn btn-saved' : 'btn btn-primary';
  }

  showToast(exists ? 'Fikir kaydedilenlerden çıkarıldı.' : 'Fikir kaydedilenlere eklendi.');
};

// Form Yardımcıları
const clearFormErrors = () => {
  Object.values(dom.errors).forEach((el) => {
    el.textContent = '';
  });
  [dom.ideaTitle, dom.ideaBody, dom.ideaAuthor].forEach((el) => el.classList.remove('input-invalid'));
};

const resetIdeaForm = () => {
  dom.ideaForm.reset();
  dom.editingIdeaId.value = '';
  dom.formHeading.textContent = 'Yeni Fikir Paylaş';
  dom.submitIdeaBtn.textContent = 'Fikri Yayınla';
  dom.cancelEditBtn.classList.add('is-hidden');
  clearFormErrors();
  updateCharCounter('', dom.bodyCharCounter);
};

const startEditIdea = (ideaId) => {
  const idea = state.ideas.find((item) => Number(item.id) === Number(ideaId));
  if (!idea) return;

  resetIdeaForm();
  dom.editingIdeaId.value = String(idea.id);
  dom.ideaTitle.value = idea.title;
  dom.ideaBody.value = idea.body;
  dom.ideaAuthor.value = String(idea.userId);

  const radio = dom.ideaForm.querySelector(`input[name="category"][value="${idea.category}"]`);
  if (radio) radio.checked = true;

  dom.acceptRules.checked = true;
  dom.formHeading.textContent = 'Fikri Düzenle';
  dom.submitIdeaBtn.textContent = 'Değişiklikleri Kaydet';
  dom.cancelEditBtn.classList.remove('is-hidden');
  updateCharCounter(idea.body, dom.bodyCharCounter);
  switchTab('form');
};

// Form Gönderimi (POST & PATCH)
const handleIdeaFormSubmit = async (event) => {
  event.preventDefault();
  clearFormErrors();

  const selectedRadio = dom.ideaForm.querySelector('input[name="category"]:checked');
  const formValues = {
    title: dom.ideaTitle.value,
    body: dom.ideaBody.value,
    userId: dom.ideaAuthor.value,
    category: selectedRadio ? selectedRadio.value : '',
    rulesAccepted: dom.acceptRules.checked,
  };

  const { isValid, errors, cleanData } = validateIdeaForm(formValues);

  if (!isValid) {
    if (errors.title) {
      dom.errors.title.textContent = errors.title;
      dom.ideaTitle.classList.add('input-invalid');
    }
    if (errors.body) {
      dom.errors.body.textContent = errors.body;
      dom.ideaBody.classList.add('input-invalid');
    }
    if (errors.author) {
      dom.errors.author.textContent = errors.author;
      dom.ideaAuthor.classList.add('input-invalid');
    }
    if (errors.category) dom.errors.category.textContent = errors.category;
    if (errors.rules) dom.errors.rules.textContent = errors.rules;
    return;
  }

  const editingId = dom.editingIdeaId.value ? Number(dom.editingIdeaId.value) : null;
  dom.submitIdeaBtn.disabled = true;

  try {
    if (editingId) {
      // Düzenleme (PATCH)
      const isLocalOnly = state.localOnlyIds.has(editingId) && getApiSource() === 'jsonplaceholder';
      if (!isLocalOnly) {
        await updateIdeaRequest(editingId, cleanData);
      }

      state.ideas = state.ideas.map((item) =>
        Number(item.id) === editingId ? { ...item, ...cleanData } : item
      );
      showToast('Fikir başarıyla güncellendi.');
    } else {
      // Yeni Fikir (POST - 201 Created)
      const created = await createIdeaRequest(cleanData);
      const uniqueId =
        getApiSource() === 'jsonplaceholder'
          ? Math.max(100, ...state.ideas.map((i) => Number(i.id))) + 1
          : Number(created.id);

      const newIdea = { ...cleanData, id: uniqueId };
      if (getApiSource() === 'jsonplaceholder') {
        state.localOnlyIds.add(uniqueId);
      }

      state.ideas = [newIdea, ...state.ideas];
      showToast('Fikir eklendi.');
    }

    resetIdeaForm();
    renderFeed();
    renderSavedIdeas();
    switchTab('feed');
  } catch (error) {
    console.error('Kaydetme hatası:', error);
    showToast('İşlem sırasında bir hata oluştu, tekrar deneyin.', 'error');
  } finally {
    dom.submitIdeaBtn.disabled = false;
  }
};

// Silme (DELETE - Onaylı)
const openDeleteConfirm = (ideaId) => {
  state.pendingDeleteId = Number(ideaId);
  dom.confirmModal.classList.remove('is-hidden');
};

const closeDeleteConfirm = () => {
  state.pendingDeleteId = null;
  dom.confirmModal.classList.add('is-hidden');
};

const executeDeleteIdea = async () => {
  const id = state.pendingDeleteId;
  if (!id) return;

  dom.confirmDeleteBtn.disabled = true;
  try {
    const isLocalOnly = state.localOnlyIds.has(id) && getApiSource() === 'jsonplaceholder';
    if (!isLocalOnly) {
      await deleteIdeaRequest(id);
    }

    state.ideas = state.ideas.filter((item) => Number(item.id) !== id);
    state.savedIds = state.savedIds.filter((savedId) => savedId !== id);
    saveSavedIds(state.savedIds);

    updateSavedBadge();
    renderFeed();
    renderSavedIdeas();
    closeDeleteConfirm();
    showToast('Fikir silindi.');
  } catch (error) {
    console.error('Silme hatası:', error);
    showToast('Fikir silinemedi, lütfen tekrar deneyin.', 'error');
  } finally {
    dom.confirmDeleteBtn.disabled = false;
  }
};

// Event Delegation (Kart İşlemleri)
const handleCardGridClick = (event) => {
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;

  const { action, id } = actionBtn.dataset;
  const numericId = Number(id);

  if (action === 'detail') openIdeaModal(numericId);
  else if (action === 'toggle-save' || action === 'remove-saved') toggleSaveIdea(numericId);
  else if (action === 'edit') startEditIdea(numericId);
  else if (action === 'delete') openDeleteConfirm(numericId);
};

// Olay Dinleyicilerini Bağla
const bindEvents = () => {
  // Hamburger menü
  dom.menuToggle.addEventListener('click', () => {
    const isOpen = dom.mainNav.classList.toggle('is-open');
    dom.menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  // Sekme geçişleri
  dom.navTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Arama (input) & Yazar Filtresi (change) -> sessionStorage
  dom.searchInput.addEventListener('input', (e) => {
    state.filters = { ...state.filters, search: e.target.value };
    state.visibleCount = PAGE_SIZE;
    saveSessionFilters(state.filters);
    renderFeed();
  });

  dom.authorFilter.addEventListener('change', (e) => {
    state.filters = { ...state.filters, authorId: e.target.value };
    state.visibleCount = PAGE_SIZE;
    saveSessionFilters(state.filters);
    renderFeed();
  });

  dom.resetFiltersBtn.addEventListener('click', () => {
    state.filters = { search: '', authorId: 'all' };
    state.visibleCount = PAGE_SIZE;
    dom.searchInput.value = '';
    dom.authorFilter.value = 'all';
    saveSessionFilters(state.filters);
    renderFeed();
  });

  dom.retryFetchBtn.addEventListener('click', loadInitialData);

  // Daha Fazla Yükle
  dom.loadMoreBtn.addEventListener('click', () => {
    state.visibleCount += PAGE_SIZE;
    renderFeed();
  });

  // Event Delegation (Akış ve Kaydedilenler)
  dom.ideasGrid.addEventListener('click', handleCardGridClick);
  dom.savedGrid.addEventListener('click', handleCardGridClick);
  dom.goToFeedBtn.addEventListener('click', () => switchTab('feed'));

  // Form
  dom.ideaBody.addEventListener('input', (e) => updateCharCounter(e.target.value, dom.bodyCharCounter));
  dom.ideaForm.addEventListener('submit', handleIdeaFormSubmit);
  dom.resetFormBtn.addEventListener('click', () => setTimeout(resetIdeaForm, 0));
  dom.cancelEditBtn.addEventListener('click', () => {
    resetIdeaForm();
    switchTab('feed');
  });

  // Ayarlar
  dom.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const prevSource = state.settings.apiSource;
    const nextSettings = {
      username: dom.usernameInput.value.trim() || 'Misafir',
      theme: dom.darkThemeToggle.checked ? 'dark' : 'light',
      apiSource: dom.apiSourceSelect.value,
    };

    state.settings = nextSettings;
    saveSettings(nextSettings);
    applySettingsToUI();
    showToast('Ayarlar kaydedildi.');

    if (prevSource !== nextSettings.apiSource) {
      loadInitialData();
    }
  });

  dom.darkThemeToggle.addEventListener('change', () => {
    state.settings = { ...state.settings, theme: dom.darkThemeToggle.checked ? 'dark' : 'light' };
    saveSettings(state.settings);
    applySettingsToUI();
  });

  // Detay Modalı
  dom.closeModalBtn.addEventListener('click', closeIdeaModal);
  dom.ideaModal.addEventListener('click', (e) => {
    if (e.target === dom.ideaModal) closeIdeaModal();
  });
  dom.modalSaveBtn.addEventListener('click', () => {
    if (state.activeModalIdeaId !== null) toggleSaveIdea(state.activeModalIdeaId);
  });

  // Silme Onay Modalı
  dom.closeConfirmBtn.addEventListener('click', closeDeleteConfirm);
  dom.cancelDeleteBtn.addEventListener('click', closeDeleteConfirm);
  dom.confirmModal.addEventListener('click', (e) => {
    if (e.target === dom.confirmModal) closeDeleteConfirm();
  });
  dom.confirmDeleteBtn.addEventListener('click', executeDeleteIdea);

  // Esc tuşu ile modalları kapatma (keydown)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dom.ideaModal.classList.contains('is-hidden')) closeIdeaModal();
      if (!dom.confirmModal.classList.contains('is-hidden')) closeDeleteConfirm();
    }
  });
};

// Başlat
const init = () => {
  applySettingsToUI();
  bindEvents();
  loadInitialData();
};

init();

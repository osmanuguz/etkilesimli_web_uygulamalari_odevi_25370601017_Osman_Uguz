// REST API istemcisi (JSONPlaceholder & yerel json-server desteği)
const API_ENDPOINTS = {
  jsonplaceholder: 'https://jsonplaceholder.typicode.com',
  jsonserver: 'http://localhost:3001',
};

const CATEGORIES = ['Web & Mobil', 'Yapay Zeka', 'Tasarım & UX', 'Sosyal Etki'];

let currentSource = 'jsonplaceholder';

export const setApiSource = (source) => {
  currentSource = API_ENDPOINTS[source] ? source : 'jsonplaceholder';
};

export const getApiSource = () => currentSource;

const getBaseUrl = () => API_ENDPOINTS[currentSource];

const requestJson = async (path, options = {}) => {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    headers: { 'Content-Type': 'application/json; charset=UTF-8', ...(options.headers || {}) },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`HTTP Hata Kodu: ${response.status}`);
  }

  const data = response.status === 204 ? null : await response.json();
  return { data, status: response.status };
};

export const fetchInitialData = async () => {
  const [postsRes, usersRes] = await Promise.all([
    requestJson('/posts'),
    requestJson('/users'),
  ]);

  // JSONPlaceholder verilerinde kategori alanı olmadığından deterministik kategori ataması
  const ideas = postsRes.data.map((post, index) => ({
    ...post,
    category: post.category || CATEGORIES[index % CATEGORIES.length],
  }));

  return { ideas, users: usersRes.data };
};

export const fetchCommentsByIdeaId = async (ideaId) => {
  const { data } = await requestJson(`/posts/${ideaId}/comments`);
  return data;
};

export const createIdeaRequest = async (payload) => {
  const { data, status } = await requestJson('/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  // POST için 201 Created kontrolü
  if (status !== 201 && status !== 200) {
    throw new Error(`Beklenmeyen oluşturma durum kodu: ${status}`);
  }

  return { ...payload, ...data, status };
};

export const updateIdeaRequest = async (id, payload) => {
  const { data, status } = await requestJson(`/posts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return { ...payload, ...data, id, status };
};

export const deleteIdeaRequest = async (id) => {
  const { status } = await requestJson(`/posts/${id}`, {
    method: 'DELETE',
  });
  return { status };
};

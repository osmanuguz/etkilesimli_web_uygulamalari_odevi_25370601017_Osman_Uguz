// DOM oluşturma ve arayüz yardımcı fonksiyonları (textContent ile XSS güvenli)

const createButton = ({ text, className, action, id }) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = text;
  btn.dataset.action = action;
  btn.dataset.id = String(id);
  return btn;
};

export const createIdeaCardElement = (idea, authorName, isSaved, mode = 'feed') => {
  const article = document.createElement('article');
  article.className = 'idea-card';
  article.dataset.ideaId = String(idea.id);

  const topDiv = document.createElement('div');

  const meta = document.createElement('div');
  meta.className = 'card-meta';

  const chip = document.createElement('span');
  chip.className = 'category-chip';
  chip.textContent = idea.category || 'Genel';

  const author = document.createElement('span');
  author.className = 'card-author';
  author.textContent = authorName;

  meta.append(chip, author);

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = idea.title;

  const excerpt = document.createElement('p');
  excerpt.className = 'card-excerpt';
  const shortText = idea.body.length > 125 ? `${idea.body.slice(0, 125)}...` : idea.body;
  excerpt.textContent = shortText;

  topDiv.append(meta, title, excerpt);

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const detailBtn = createButton({
    text: 'Detay',
    className: 'btn btn-secondary btn-sm',
    action: 'detail',
    id: idea.id,
  });

  actions.append(detailBtn);

  if (mode === 'feed') {
    const saveBtn = createButton({
      text: isSaved ? 'Kaydedildi' : 'Kaydet',
      className: isSaved ? 'btn btn-saved btn-sm' : 'btn btn-outline btn-sm',
      action: 'toggle-save',
      id: idea.id,
    });

    const editBtn = createButton({
      text: 'Düzenle',
      className: 'btn btn-outline btn-sm',
      action: 'edit',
      id: idea.id,
    });

    const deleteBtn = createButton({
      text: 'Sil',
      className: 'btn btn-danger btn-sm',
      action: 'delete',
      id: idea.id,
    });

    actions.append(saveBtn, editBtn, deleteBtn);
  } else {
    const removeSavedBtn = createButton({
      text: 'Listeden Çıkar',
      className: 'btn btn-danger btn-sm',
      action: 'remove-saved',
      id: idea.id,
    });
    actions.append(removeSavedBtn);
  }

  article.append(topDiv, actions);
  return article;
};

export const renderCommentsAccordion = (container, comments) => {
  container.replaceChildren();

  if (!comments.length) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'field-hint';
    emptyMsg.textContent = 'Bu fikir için henüz yorum yapılmamış.';
    container.append(emptyMsg);
    return;
  }

  comments.forEach((comment, index) => {
    const item = document.createElement('div');
    item.className = 'accordion-item';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'accordion-trigger';
    trigger.setAttribute('aria-expanded', index === 0 ? 'true' : 'false');

    const titleSpan = document.createElement('span');
    titleSpan.textContent = comment.name;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'accordion-icon';
    iconSpan.textContent = index === 0 ? '−' : '+';

    trigger.append(titleSpan, iconSpan);

    const panel = document.createElement('div');
    panel.className = index === 0 ? 'accordion-panel' : 'accordion-panel is-hidden';

    const email = document.createElement('span');
    email.className = 'accordion-email';
    email.textContent = comment.email;

    const body = document.createElement('p');
    body.textContent = comment.body;

    panel.append(email, body);

    trigger.addEventListener('click', () => {
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!isExpanded));
      iconSpan.textContent = isExpanded ? '+' : '−';
      panel.classList.toggle('is-hidden', isExpanded);
    });

    item.append(trigger, panel);
    container.append(item);
  });
};

export const showToast = (message, type = 'success') => {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = type === 'error' ? 'toast toast-error' : 'toast';
  toast.textContent = message;
  container.append(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
};

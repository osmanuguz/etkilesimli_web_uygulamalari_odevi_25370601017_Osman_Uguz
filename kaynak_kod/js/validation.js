// Form doğrulama kuralları
export const validateIdeaForm = ({ title, body, userId, category, rulesAccepted }) => {
  const errors = {};
  const trimmedTitle = title.trim();
  const trimmedBody = body.trim();

  if (trimmedTitle.length < 5 || trimmedTitle.length > 80) {
    errors.title = 'Başlık en az 5, en fazla 80 karakter olmalıdır.';
  }

  if (trimmedBody.length < 20) {
    errors.body = `İçerik en az 20 karakter olmalıdır (şu an: ${trimmedBody.length}).`;
  }

  if (!userId) {
    errors.author = 'Lütfen bir yazar seçiniz.';
  }

  if (!category) {
    errors.category = 'Lütfen bir kategori seçiniz.';
  }

  if (!rulesAccepted) {
    errors.rules = 'Devam etmek için paylaşım kurallarını kabul etmelisiniz.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleanData: {
      title: trimmedTitle,
      body: trimmedBody,
      userId: Number(userId),
      category,
    },
  };
};

export const updateCharCounter = (text, counterElement) => {
  const len = text.trim().length;
  counterElement.textContent = `${len} karakter (en az 20)`;
  counterElement.classList.toggle('is-valid', len >= 20);
};

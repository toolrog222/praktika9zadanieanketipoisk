const BASE_URL = 'https://dummyjson.com/users';
const PAGE_SIZE = 6;

const searchInput = document.getElementById('search');
const listEl = document.getElementById('list');
const messageEl = document.getElementById('message');
const loadMoreBtn = document.getElementById('load-more');
const loadMoreWrapper = document.getElementById('load-more-wrapper');

let skip = 0;
let total = 0;
let loaded = 0;
let currentQuery = '';
let isLoading = false;

function setMessage(text) {
  messageEl.textContent = text || '';
}

function setLoading(state) {
  isLoading = state;
  loadMoreBtn.disabled = state;
}

function showLoadMore() {
  loadMoreWrapper.classList.remove('hidden');
}

function hideLoadMore() {
  loadMoreWrapper.classList.add('hidden');
}

function createUserCard(user) {
  const card = document.createElement('div');
  card.className = 'user-card';
  card.dataset.id = user.id;

  const img = document.createElement('img');
  img.src = user.image;
  img.alt = `${user.firstName} ${user.lastName}`;
  img.width = 50;

  const info = document.createElement('div');
  info.className = 'user-info';

  const name = document.createElement('strong');
  name.textContent = `${user.firstName} ${user.lastName}`;

  const emailLine = document.createElement('div');
  emailLine.className = 'meta';
  emailLine.textContent = user.email;

  const cityLine = document.createElement('div');
  cityLine.className = 'meta';
  const city = user.address && user.address.city ? user.address.city : '—';
  cityLine.textContent = `Город: ${city}`;

  info.append(name, emailLine, cityLine);
  card.append(img, info);
  return card;
}

function renderUsers(users, append = true) {
  if (!append) {
    listEl.innerHTML = '';
  }
  const fragment = document.createDocumentFragment();
  users.forEach((user) => fragment.append(createUserCard(user)));
  listEl.append(fragment);
}

async function fetchUsers() {
  if (isLoading) return;
  setMessage('');
  setLoading(true);
  if (skip === 0) {
    loadMoreBtn.textContent = 'Загрузка...';
  } else {
    loadMoreBtn.textContent = 'Загрузка...';
  }

  try {
    const response = await fetch(`${BASE_URL}?limit=${PAGE_SIZE}&skip=${skip}`);
    if (!response.ok) {
      throw new Error(`Ошибка сервера: ${response.status}`);
    }
    const data = await response.json();
    total = data.total;
    loaded += data.users.length;
    renderUsers(data.users, skip !== 0);
    skip += PAGE_SIZE;

    if (loaded >= total) {
      hideLoadMore();
    } else {
      showLoadMore();
    }
  } catch (error) {
    setMessage(`Не удалось загрузить пользователей: ${error.message}`);
  } finally {
    loadMoreBtn.textContent = 'Загрузить ещё';
    setLoading(false);
  }
}

async function searchUsers(query) {
  if (isLoading) return;
  setMessage('');
  setLoading(true);
  loadMoreBtn.textContent = 'Загрузка...';
  hideLoadMore();
  listEl.innerHTML = '';

  try {
    const response = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) {
      throw new Error(`Ошибка сервера: ${response.status}`);
    }
    const data = await response.json();
    if (!data.users || data.users.length === 0) {
      setMessage('Пользователи не найдены');
    } else {
      renderUsers(data.users, false);
    }
  } catch (error) {
    setMessage(`Ошибка поиска: ${error.message}`);
  } finally {
    loadMoreBtn.textContent = 'Загрузить ещё';
    setLoading(false);
  }
}

function resetToDefaultList() {
  skip = 0;
  loaded = 0;
  currentQuery = '';
  listEl.innerHTML = '';
  setMessage('');
  showLoadMore();
  fetchUsers();
}

let searchTimer;

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const query = searchInput.value.trim();
    if (query === '') {
      resetToDefaultList();
      return;
    }
    currentQuery = query;
    searchUsers(query);
  }, 400);
});

loadMoreBtn.addEventListener('click', () => {
  fetchUsers();
});

function openModal() {
  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: '1000'
  });

  const box = document.createElement('div');
  Object.assign(box.style, {
    background: '#fff',
    padding: '20px',
    borderRadius: '6px',
    maxWidth: '420px',
    width: '90%',
    position: 'relative',
    maxHeight: '80vh',
    overflowY: 'auto'
  });

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  Object.assign(closeBtn.style, {
    position: 'absolute',
    top: '10px',
    right: '10px',
    cursor: 'pointer',
    fontSize: '20px',
    border: 'none',
    background: 'transparent',
    lineHeight: '1'
  });

  const content = document.createElement('div');
  content.textContent = 'Загрузка...';

  function onKeydown(event) {
    if (event.key === 'Escape') {
      close();
    }
  }

  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onKeydown);
  }

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  document.addEventListener('keydown', onKeydown);

  box.append(closeBtn, content);
  overlay.append(box);
  document.body.append(overlay);

  return { content, close };
}

listEl.addEventListener('click', async (event) => {
  const card = event.target.closest('[data-id]');
  if (!card) return;
  const id = card.dataset.id;
  if (!id) return;

  const modal = openModal();
  try {
    const response = await fetch(`${BASE_URL}/${id}`);
    if (!response.ok) {
      throw new Error(`Ошибка сервера: ${response.status}`);
    }
    const user = await response.json();

    modal.content.textContent = '';
    const title = document.createElement('h3');
    title.textContent = `${user.firstName} ${user.lastName}`;
    Object.assign(title.style, { marginTop: '0', marginBottom: '12px' });

    const info = document.createElement('div');
    Object.assign(info.style, { lineHeight: '1.6', fontSize: '14px' });

    const rows = [
      ['Телефон', user.phone],
      ['Возраст', user.age],
      ['Компания', user.company ? user.company.name : '—'],
      ['Должность', user.company ? user.company.title : '—'],
      ['Адрес', user.address ? `${user.address.country}, ${user.address.city}, ${user.address.address}` : '—']
    ];

    rows.forEach(([label, value]) => {
      const row = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = `${label}: `;
      const span = document.createElement('span');
      span.textContent = value != null ? value : '—';
      row.append(strong, span);
      info.append(row);
    });

    modal.content.append(title, info);
  } catch (error) {
    modal.content.textContent = `Ошибка загрузки данных: ${error.message}`;
  }
});

fetchUsers();
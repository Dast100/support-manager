// ===== Инициализация =====
let currentUser = null;
let currentMasterTab = { supports: null, vkachki: null, reattest: null };

document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initNavigation();
    initModals();
});

// ===== Авторизация =====
function initAuth() {
    const loginBtn = document.getElementById('discord-login');
    const user = Auth.getUser();

    if (user) {
        showApp(user);
    } else {
        document.getElementById('auth-screen').classList.remove('hidden');
        loginBtn.addEventListener('click', () => {
            const u = Auth.loginDiscord();
            if (u) showApp(u);
        });
    }
}

function showApp(user) {
    currentUser = user;
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    document.getElementById('user-name').textContent = user.nick;
    const avatar = document.getElementById('user-avatar');
    if (user.avatar) avatar.src = user.avatar;
    else avatar.style.display = 'none';

    document.getElementById('logout-btn').onclick = () => Auth.logout();

    // Рендер активной вкладки
    renderSupportsTab();
    renderVkachkiTab();
    renderReattestTab();
    renderNotes('meetings');
    renderNotes('interview-support');
    renderNotes('interview-master');
    renderAccessTab();
}

// ===== Навигация =====
function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = item.dataset.tab;
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            document.getElementById('tab-' + tab).classList.add('active');
        });
    });
}

// ===== Модалки =====
function initModals() {
    const noteForm = document.getElementById('note-form');
    noteForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const type = document.getElementById('note-type').value;
        const note = {
            id: document.getElementById('note-id').value || undefined,
            title: document.getElementById('note-title').value,
            text: document.getElementById('note-text').value
        };
        DB.saveNote(type, note);
        closeNoteModal();
        renderNotes(type);
        showToast('Заметка сохранена');
    });

    const entityForm = document.getElementById('entity-form');
    entityForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const handler = entityForm._handler;
        if (handler) handler();
    });
}

function openNoteModal(type, note = null) {
    document.getElementById('note-type').value = type;
    document.getElementById('note-id').value = note?.id || '';
    document.getElementById('note-title').value = note?.title || '';
    document.getElementById('note-text').value = note?.text || '';
    const titles = {
        meetings: 'Заметка собрания',
        'interview-support': 'Собеседование на саппорта',
        'interview-master': 'Собеседование на мастера'
    };
    document.getElementById('modal-title').textContent = titles[type] || 'Заметка';
    document.getElementById('note-modal').classList.remove('hidden');
}

function closeNoteModal() {
    document.getElementById('note-modal').classList.add('hidden');
}

function openEntityModal(title, handler) {
    document.getElementById('entity-modal-title').textContent = title;
    document.getElementById('entity-name').value = '';
    document.getElementById('entity-accepted-date').value = '';
    document.getElementById('entity-form')._handler = handler;
    document.getElementById('entity-modal').classList.remove('hidden');
}

function closeEntityModal() {
    document.getElementById('entity-modal').classList.add('hidden');
}

// ===== Вкладка "Саппорты мастеров" =====
function renderSupportsTab() {
    const masters = DB.getMasters();
    const subtabs = document.getElementById('supports-subtabs');
    const content = document.getElementById('supports-content');

    subtabs.innerHTML = '';
    masters.forEach(m => {
        const btn = document.createElement('button');
        btn.className = 'sub-tab';
        btn.textContent = m.nick;
        btn.onclick = () => {
            currentMasterTab.supports = m.id;
            renderSupportsSubtab(m.id);
            subtabs.querySelectorAll('.sub-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        };
        subtabs.appendChild(btn);
    });

    if (!currentMasterTab.supports || !masters.find(m => m.id === currentMasterTab.supports)) {
        currentMasterTab.supports = masters[0]?.id;
    }

    if (currentMasterTab.supports) {
        subtabs.querySelectorAll('.sub-tab').forEach(b => {
            if (b.textContent === masters.find(m => m.id === currentMasterTab.supports).nick) {
                b.classList.add('active');
            }
        });
        renderSupportsSubtab(currentMasterTab.supports);
    } else {
        content.innerHTML = '<p style="color:#7a7a90">Нет мастеров</p>';
    }

    function renderSupportsSubtab(masterId) {
        const supports = DB.getSupports().filter(s => s.masterId === masterId);
        content.innerHTML = `
            <div class="notes-toolbar">
                <button class="btn-primary" onclick="addSupport('${masterId}')">+ Добавить саппорта</button>
            </div>
            <div class="cards-grid">
                ${supports.length ? supports.map(s => `
                    <div class="card">
                        <div class="card-header">
                            <div>
                                <div class="card-title">${escapeHtml(s.nick)}</div>
                                <div class="card-meta">Принят: ${formatDate(s.acceptedAt)}</div>
                            </div>
                            <span class="status-badge status-ok">Активен</span>
                        </div>
                        <div class="card-actions">
                            <button class="btn-danger btn-small" onclick="removeSupport('${s.id}')">Удалить</button>
                        </div>
                    </div>
                `).join('') : '<p style="color:#7a7a90">Саппортов пока нет</p>'}
            </div>
        `;
    }
}

function addSupport(masterId) {
    openEntityModal('Добавить саппорта', () => {
        const nick = document.getElementById('entity-name').value;
        const date = document.getElementById('entity-accepted-date').value;
        if (!nick) return;
        DB.addSupport(masterId, nick, date ? new Date(date).toISOString() : new Date().toISOString());
        closeEntityModal();
        renderSupportsTab();
        showToast('Саппорт добавлен');
    });
}

function removeSupport(id) {
    if (!confirm('Удалить саппорта?')) return;
    DB.removeSupport(id);
    renderSupportsTab();
    showToast('Саппорт удалён');
}

// ===== Вкладка "Вкачки" =====
function renderVkachkiTab() {
    const masters = DB.getMasters();
    const subtabs = document.getElementById('vkachki-subtabs');
    const content = document.getElementById('vkachki-content');

    subtabs.innerHTML = '';
    masters.forEach(m => {
        const btn = document.createElement('button');
        btn.className = 'sub-tab';
        btn.textContent = m.nick;
        btn.onclick = () => {
            currentMasterTab.vkachki = m.id;
            renderVkachkiSubtab(m.id);
            subtabs.querySelectorAll('.sub-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        };
        subtabs.appendChild(btn);
    });

    if (!currentMasterTab.vkachki || !masters.find(m => m.id === currentMasterTab.vkachki)) {
        currentMasterTab.vkachki = masters[0]?.id;
    }

    if (currentMasterTab.vkachki) {
        subtabs.querySelectorAll('.sub-tab').forEach(b => {
            if (b.textContent === masters.find(m => m.id === currentMasterTab.vkachki).nick) {
                b.classList.add('active');
            }
        });
        renderVkachkiSubtab(currentMasterTab.vkachki);
    }

    function renderVkachkiSubtab(masterId) {
        const allVkachki = DB.getVkachki().filter(v => v.masterId === masterId);
        const supports = DB.getSupports().filter(s => s.masterId === masterId);

        // Саппорты, которым нужна вкачка (приняты >= 3 дней назад)
        const needVkachka = supports.filter(s => {
            const days = daysSince(s.acceptedAt);
            const hasPending = allVkachki.some(v => v.supportId === s.id && !v.done);
            const hasDone = allVkachki.some(v => v.supportId === s.id && v.done);
            return days >= 3 && !hasPending && !hasDone;
        });

        // Просроченные (приняты >= 5 дней назад и вкачка не проведена)
        const overdue = supports.filter(s => {
            const days = daysSince(s.acceptedAt);
            const hasDone = allVkachki.some(v => v.supportId === s.id && v.done);
            return days >= 5 && !hasDone;
        });

        const supportMap = {};
        supports.forEach(s => supportMap[s.id] = s);

        content.innerHTML = `
            <div class="notes-toolbar">
                <button class="btn-primary" onclick="addVkachka('${masterId}')">+ Запланировать вкачку</button>
            </div>

            ${overdue.length ? `
                <h3 style="margin: 16px 0 12px; font-size:15px; color:#ff6b6b;">⚠ Просроченные вкачки</h3>
                <div class="cards-grid" style="margin-bottom:24px;">
                    ${overdue.map(s => `
                        <div class="card" style="border-color:#4a2a2a;">
                            <div class="card-header">
                                <div>
                                    <div class="card-title">${escapeHtml(s.nick)}</div>
                                    <div class="card-meta">Принят: ${formatDate(s.acceptedAt)} (${daysSince(s.acceptedAt)} дн. назад)</div>
                                </div>
                                <span class="status-badge status-danger">Просрочено</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            ${needVkachka.length ? `
                <h3 style="margin: 16px 0 12px; font-size:15px; color:#ffd76b;">Нужна вкачка (${needVkachka.length})</h3>
                <div class="cards-grid" style="margin-bottom:24px;">
                    ${needVkachka.map(s => `
                        <div class="card" style="border-color:#4a4a2a;">
                            <div class="card-header">
                                <div>
                                    <div class="card-title">${escapeHtml(s.nick)}</div>
                                    <div class="card-meta">Принят: ${formatDate(s.acceptedAt)} (${daysSince(s.acceptedAt)} дн. назад)</div>
                                </div>
                                <span class="status-badge status-warn">Пора вкачать</span>
                            </div>
                            <div class="card-actions">
                                <button class="btn-primary btn-small" onclick="addVkachka('${masterId}', '${s.id}')">Запланировать</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            <h3 style="margin: 16px 0 12px; font-size:15px;">Все вкачки</h3>
            <div class="cards-grid">
                ${allVkachki.length ? allVkachki.sort((a,b) => new Date(b.plannedAt) - new Date(a.plannedAt)).map(v => {
                    const s = supportMap[v.supportId];
                    const overdueFlag = !v.done && new Date(v.plannedAt) < new Date();
                    return `
                        <div class="card" ${overdueFlag ? 'style="border-color:#4a2a2a;"' : ''}>
                            <div class="card-header">
                                <div>
                                    <div class="card-title">${s ? escapeHtml(s.nick) : 'Удалённый саппорт'}</div>
                                    <div class="card-meta">План: ${formatDate(v.plannedAt)}</div>
                                </div>
                                <span class="status-badge ${v.done ? 'status-ok' : (overdueFlag ? 'status-danger' : 'status-info')}">
                                    ${v.done ? 'Проведена' : (overdueFlag ? 'Просрочена' : 'Запланирована')}
                                </span>
                            </div>
                            <div class="card-actions">
                                <button class="btn-secondary btn-small" onclick="toggleVkachka('${v.id}')">
                                    ${v.done ? 'Отменить' : 'Провести'}
                                </button>
                                <button class="btn-danger btn-small" onclick="removeVkachka('${v.id}')">Удалить</button>
                            </div>
                        </div>
                    `;
                }).join('') : '<p style="color:#7a7a90">Вкачек пока нет</p>'}
            </div>
        `;
    }
}

function addVkachka(masterId, supportId = null) {
    const supports = DB.getSupports().filter(s => s.masterId === masterId);
    if (!supports.length) {
        showToast('Сначала добавьте саппорта');
        return;
    }

    openEntityModal('Запланировать вкачку', () => {
        const nick = document.getElementById('entity-name').value;
        const date = document.getElementById('entity-accepted-date').value;
        if (!nick) return;
        // Ищем саппорта по нику или создаём
        let support = supports.find(s => s.nick.toLowerCase() === nick.toLowerCase());
        if (!support) {
            support = DB.addSupport(masterId, nick, new Date().toISOString());
        }
        DB.addVkachka(masterId, support.id, date ? new Date(date).toISOString() : new Date().toISOString());
        closeEntityModal();
        renderVkachkiTab();
        showToast('Вкачка запланирована');
    });

    if (supportId) {
        const s = supports.find(x => x.id === supportId);
        document.getElementById('entity-name').value = s?.nick || '';
    }
}

function toggleVkachka(id) {
    DB.toggleVkachkaDone(id);
    renderVkachkiTab();
    showToast('Статус вкачки обновлён');
}

function removeVkachka(id) {
    if (!confirm('Удалить вкачку?')) return;
    DB.removeVkachka(id);
    renderVkachkiTab();
}

// ===== Вкладка "Переаттестации" (аналогично вкачкам, но без 3-дневного правила) =====
function renderReattestTab() {
    const masters = DB.getMasters();
    const subtabs = document.getElementById('reattest-subtabs');
    const content = document.getElementById('reattest-content');

    subtabs.innerHTML = '';
    masters.forEach(m => {
        const btn = document.createElement('button');
        btn.className = 'sub-tab';
        btn.textContent = m.nick;
        btn.onclick = () => {
            currentMasterTab.reattest = m.id;
            renderReattestSubtab(m.id);
            subtabs.querySelectorAll('.sub-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        };
        subtabs.appendChild(btn);
    });

    if (!currentMasterTab.reattest || !masters.find(m => m.id === currentMasterTab.reattest)) {
        currentMasterTab.reattest = masters[0]?.id;
    }

    if (currentMasterTab.reattest) {
        subtabs.querySelectorAll('.sub-tab').forEach(b => {
            if (b.textContent === masters.find(m => m.id === currentMasterTab.reattest).nick) {
                b.classList.add('active');
            }
        });
        renderReattestSubtab(currentMasterTab.reattest);
    }

    function renderReattestSubtab(masterId) {
        const all = DB.getReattest().filter(v => v.masterId === masterId);
        const supports = DB.getSupports().filter(s => s.masterId === masterId);
        const supportMap = {};
        supports.forEach(s => supportMap[s.id] = s);

        // Просроченные переаттестации
        const overdue = all.filter(v => !v.done && new Date(v.plannedAt) < new Date());

        content.innerHTML = `
            <div class="notes-toolbar">
                <button class="btn-primary" onclick="addReattest('${masterId}')">+ Запланировать переаттестацию</button>
            </div>

            ${overdue.length ? `
                <h3 style="margin: 16px 0 12px; font-size:15px; color:#ff6b6b;">⚠ Просроченные переаттестации</h3>
                <div class="cards-grid" style="margin-bottom:24px;">
                    ${overdue.map(v => {
                        const s = supportMap[v.supportId];
                        return `
                            <div class="card" style="border-color:#4a2a2a;">
                                <div class="card-header">
                                    <div>
                                        <div class="card-title">${s ? escapeHtml(s.nick) : '—'}</div>
                                        <div class="card-meta">План: ${formatDate(v.plannedAt)}</div>
                                    </div>
                                    <span class="status-badge status-danger">Просрочено</span>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            ` : ''}

            <h3 style="margin: 16px 0 12px; font-size:15px;">Все переаттестации</h3>
            <div class="cards-grid">
                ${all.length ? all.sort((a,b) => new Date(b.plannedAt) - new Date(a.plannedAt)).map(v => {
                    const s = supportMap[v.supportId];
                    const overdueFlag = !v.done && new Date(v.plannedAt) < new Date();
                    return `
                        <div class="card" ${overdueFlag ? 'style="border-color:#4a2a2a;"' : ''}>
                            <div class="card-header">
                                <div>
                                    <div class="card-title">${s ? escapeHtml(s.nick) : 'Удалённый саппорт'}</div>
                                    <div class="card-meta">План: ${formatDate(v.plannedAt)}</div>
                                </div>
                                <span class="status-badge ${v.done ? 'status-ok' : (overdueFlag ? 'status-danger' : 'status-info')}">
                                    ${v.done ? 'Проведена' : (overdueFlag ? 'Просрочена' : 'Запланирована')}
                                </span>
                            </div>
                            <div class="card-actions">
                                <button class="btn-secondary btn-small" onclick="toggleReattest('${v.id}')">
                                    ${v.done ? 'Отменить' : 'Провести'}
                                </button>
                                <button class="btn-danger btn-small" onclick="removeReattest('${v.id}')">Удалить</button>
                            </div>
                        </div>
                    `;
                }).join('') : '<p style="color:#7a7a90">Переаттестаций пока нет</p>'}
            </div>
        `;
    }
}

function addReattest(masterId) {
    const supports = DB.getSupports().filter(s => s.masterId === masterId);
    if (!supports.length) {
        showToast('Сначала добавьте саппорта');
        return;
    }
    openEntityModal('Запланировать переаттестацию', () => {
        const nick = document.getElementById('entity-name').value;
        const date = document.getElementById('entity-accepted-date').value;
        if (!nick) return;
        let support = supports.find(s => s.nick.toLowerCase() === nick.toLowerCase());
        if (!support) {
            support = DB.addSupport(masterId, nick, new Date().toISOString());
        }
        DB.addReattest(masterId, support.id, date ? new Date(date).toISOString() : new Date().toISOString());
        closeEntityModal();
        renderReattestTab();
        showToast('Переаттестация запланирована');
    });
}

function toggleReattest(id) {
    DB.toggleReattestDone(id);
    renderReattestTab();
    showToast('Статус переаттестации обновлён');
}

function removeReattest(id) {
    if (!confirm('Удалить переаттестацию?')) return;
    DB.removeReattest(id);
    renderReattestTab();
}

// ===== Заметки =====
function renderNotes(type) {
    const listId = type + '-list';
    const container = document.getElementById(listId);
    if (!container) return;
    const notes = DB.getNotes(type).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = notes.length ? notes.map(n => `
        <div class="note-card">
            <div class="note-card-header">
                <div class="note-card-title">${escapeHtml(n.title)}</div>
                <div class="note-card-date">${formatDate(n.createdAt)}</div>
            </div>
            <div class="note-card-text">${escapeHtml(n.text)}</div>
            <div class="card-actions">
                <button class="btn-secondary btn-small" onclick="editNote('${type}', '${n.id}')">Редактировать</button>
                <button class="btn-danger btn-small" onclick="deleteNote('${type}', '${n.id}')">Удалить</button>
            </div>
        </div>
    `).join('') : '<p style="color:#7a7a90">Заметок пока нет</p>';
}

function editNote(type, id) {
    const note = DB.getNotes(type).find(n => n.id === id);
    if (note) openNoteModal(type, note);
}

function deleteNote(type, id) {
    if (!confirm('Удалить заметку?')) return;
    DB.deleteNote(type, id);
    renderNotes(type);
    showToast('Заметка удалена');
}

// ===== Управление доступом =====
function renderAccessTab() {
    const container = document.getElementById('access-list');
    const list = DB.getAccess();
    container.innerHTML = list.map(u => `
        <div class="access-row">
            <div class="access-user">
                <img src="${u.avatar || 'https://cdn.discordapp.com/embed/avatars/0.png'}" alt="">
                <div>
                    <div class="name">${escapeHtml(u.nick)}</div>
                    <div class="role">${u.role === 'admin' ? 'Администратор' : 'Пользователь'}</div>
                </div>
            </div>
            ${u.id !== currentUser.id ? `
                <button class="btn-danger btn-small" onclick="removeAccess('${u.id}')">Удалить</button>
            ` : '<span class="status-badge status-ok">Это вы</span>'}
        </div>
    `).join('') || '<p style="color:#7a7a90">Нет пользователей</p>';
}

function removeAccess(id) {
    if (!confirm('Удалить доступ?')) return;
    const list = DB.getAccess().filter(u => u.id !== id);
    DB.saveAccess(list);
    renderAccessTab();
    showToast('Доступ удалён');
}

// ===== Утилиты =====
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
}

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function daysSince(iso) {
    const d = new Date(iso);
    const now = new Date();
    return Math.floor((now - d) / (1000 * 60 * 60 * 24));
}

function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}
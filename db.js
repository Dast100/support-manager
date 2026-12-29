// Простая "база данных" на localStorage.
// В продакшене замените на реальный backend (см. README).

const DB = {
    _prefix: 'sm_',

    _get(key) {
        const raw = localStorage.getItem(this._prefix + key);
        return raw ? JSON.parse(raw) : null;
    },

    _set(key, val) {
        localStorage.setItem(this._prefix + key, JSON.stringify(val));
    },

    // ---------- Мастера ----------
    getMasters() {
        return this._get('masters') || [
            { id: 'm1', nick: 'MasterAlex' },
            { id: 'm2', nick: 'MasterKira' },
            { id: 'm3', nick: 'MasterDima' }
        ];
    },

    // ---------- Саппорты ----------
    getSupports() {
        return this._get('supports') || [];
    },

    addSupport(masterId, nick, acceptedAt) {
        const supports = this.getSupports();
        const support = {
            id: 's_' + Date.now(),
            masterId,
            nick,
            acceptedAt: acceptedAt || new Date().toISOString(),
            status: 'active'
        };
        supports.push(support);
        this._set('supports', supports);
        return support;
    },

    updateSupport(id, patch) {
        const supports = this.getSupports();
        const idx = supports.findIndex(s => s.id === id);
        if (idx !== -1) {
            supports[idx] = { ...supports[idx], ...patch };
            this._set('supports', supports);
        }
    },

    removeSupport(id) {
        const supports = this.getSupports().filter(s => s.id !== id);
        this._set('supports', supports);
    },

    // ---------- Вкачки ----------
    getVkachki() {
        return this._get('vkachki') || [];
    },

    addVkachka(masterId, supportId, plannedAt) {
        const list = this.getVkachki();
        const item = {
            id: 'v_' + Date.now(),
            masterId,
            supportId,
            plannedAt: plannedAt || new Date().toISOString(),
            done: false,
            doneAt: null
        };
        list.push(item);
        this._set('vkachki', list);
        return item;
    },

    toggleVkachkaDone(id) {
        const list = this.getVkachki();
        const idx = list.findIndex(v => v.id === id);
        if (idx !== -1) {
            list[idx].done = !list[idx].done;
            list[idx].doneAt = list[idx].done ? new Date().toISOString() : null;
            this._set('vkachki', list);
        }
    },

    removeVkachka(id) {
        this._set('vkachki', this.getVkachki().filter(v => v.id !== id));
    },

    // ---------- Переаттестации ----------
    getReattest() {
        return this._get('reattest') || [];
    },

    addReattest(masterId, supportId, plannedAt) {
        const list = this.getReattest();
        const item = {
            id: 'r_' + Date.now(),
            masterId,
            supportId,
            plannedAt: plannedAt || new Date().toISOString(),
            done: false,
            doneAt: null
        };
        list.push(item);
        this._set('reattest', list);
        return item;
    },

    toggleReattestDone(id) {
        const list = this.getReattest();
        const idx = list.findIndex(v => v.id === id);
        if (idx !== -1) {
            list[idx].done = !list[idx].done;
            list[idx].doneAt = list[idx].done ? new Date().toISOString() : null;
            this._set('reattest', list);
        }
    },

    removeReattest(id) {
        this._set('reattest', this.getReattest().filter(v => v.id !== id));
    },

    // ---------- Заметки ----------
    getNotes(type) {
        const all = this._get('notes') || {};
        return all[type] || [];
    },

    saveNote(type, note) {
        const all = this._get('notes') || {};
        const list = all[type] || [];
        if (note.id) {
            const idx = list.findIndex(n => n.id === note.id);
            if (idx !== -1) list[idx] = { ...list[idx], ...note };
        } else {
            note.id = 'n_' + Date.now();
            note.createdAt = new Date().toISOString();
            list.push(note);
        }
        all[type] = list;
        this._set('notes', all);
    },

    deleteNote(type, id) {
        const all = this._get('notes') || {};
        all[type] = (all[type] || []).filter(n => n.id !== id);
        this._set('notes', all);
    },

    // ---------- Доступ ----------
    getAccess() {
        return this._get('access') || [
            { id: 'u1', nick: 'Admin#0001', role: 'admin', avatar: '' }
        ];
    },

    saveAccess(list) {
        this._set('access', list);
    }
};
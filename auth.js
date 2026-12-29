// Конфигурация Discord OAuth2.
// В реальном проекте нужно создать приложение на https://discord.com/developers/applications
// и указать redirect URI. Здесь — демо-режим с локальной авторизацией.

const DISCORD_CONFIG = {
    clientId: 'YOUR_CLIENT_ID',
    redirectUri: window.location.origin + window.location.pathname,
    scopes: 'identify',
    // Демо-режим: если не настроено — используется локальная авторизация
    demoMode: true
};

const Auth = {
    getUser() {
        const raw = localStorage.getItem('sm_user');
        return raw ? JSON.parse(raw) : null;
    },

    setUser(user) {
        localStorage.setItem('sm_user', JSON.stringify(user));
    },

    logout() {
        localStorage.removeItem('sm_user');
        window.location.reload();
    },

    // Демо-вход
    demoLogin() {
        const user = {
            id: 'demo_' + Date.now(),
            nick: 'DemoUser',
            avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
            role: 'admin'
        };
        this.setUser(user);
        return user;
    },

    // Реальный OAuth2 (для продакшена)
    loginDiscord() {
        if (DISCORD_CONFIG.demoMode) {
            return this.demoLogin();
        }
        const params = new URLSearchParams({
            client_id: DISCORD_CONFIG.clientId,
            redirect_uri: DISCORD_CONFIG.redirectUri,
            response_type: 'code',
            scope: DISCORD_CONFIG.scopes
        });
        window.location.href = 'https://discord.com/oauth2/authorize?' + params;
    }
};
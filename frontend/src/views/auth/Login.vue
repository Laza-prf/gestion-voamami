<template>
    <main class="auth-page">
        <header class="auth-header">
            <div class="header-actions">
                <button
                    type="button"
                    class="theme-toggle"
                    :aria-label="isDark ? 'Activer le mode clair' : 'Activer le mode sombre'"
                    :title="isDark ? 'Mode clair' : 'Mode sombre'"
                    @click="toggleTheme"
                >
                    <svg v-if="isDark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                    </svg>
                    <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
                    </svg>
                    <span>{{ isDark ? "Mode clair" : "Mode sombre" }}</span>
                </button>
            </div>
        </header>

        <section class="auth-card" aria-labelledby="login-title">
            <div class="auth-content">
                <div class="card-brand">
                    <span>E-VOAMAMI</span>
                    <img :src="fidLogo" alt="Logo FID" />
                </div>
                <div class="auth-heading">
                    <p class="eyebrow">Connexion à votre espace</p>
                    <h1 id="login-title">Bienvenue</h1>
                    <p>
                        Entrez vos identifiants pour continuer.
                    </p>
                </div>

                <form class="login-form" @submit.prevent="onLogin" novalidate>
                    <div class="field">
                        <label for="email">Email</label>
                        <input
                            id="email"
                            v-model.trim="email"
                            type="email"
                            autocomplete="email"
                            placeholder="exemple@gmail.com"
                            :disabled="loading"
                            required
                        />
                    </div>

                    <div class="field">
                        <label for="password">Mot de passe</label>
                        <div class="password-input-wrap">
                            <input
                                id="password"
                                v-model="password"
                                :type="showPassword ? 'text' : 'password'"
                                autocomplete="current-password"
                                placeholder="Entrez votre mot de passe"
                                :disabled="loading"
                                required
                            />
                            <button
                                type="button"
                                class="password-toggle"
                                :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
                                :aria-pressed="showPassword"
                                :disabled="loading"
                                @click="showPassword = !showPassword"
                            >
                                <svg v-if="showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                                    <circle cx="12" cy="12" r="3" />
                                    <path d="m3 3 18 18" />
                                </svg>
                                <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div v-if="error" class="error-message" role="alert">
                        <span class="error-icon">!</span>
                        <span>{{ error }}</span>
                    </div>
                    <router-link
                        v-if="offlineUnlockAvailable"
                        to="/offline-unlock"
                        class="offline-unlock-link"
                    >
                        Déverrouiller avec mon code PIN hors ligne
                    </router-link>
                    <button
                        type="submit"
                        class="submit-button"
                        :disabled="loading"
                    >
                        <span v-if="loading" class="button-spinner"></span>
                        {{ loading ? "Connexion..." : "Se connecter" }}
                        <svg v-if="!loading" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path d="M5 12h14m-7-7 7 7-7 7" />
                        </svg>
                    </button>

                    <router-link to="/mot-de-passe-oublie" class="forgot-password">
                        Mot de passe oublié ?
                    </router-link>
                </form>
            </div>
        </section>
        <p class="page-footer">© {{ new Date().getFullYear() }} · Accès réservé aux utilisateurs autorisés</p>
    </main>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.store.js";
import fidLogo from "../../assets/images/FID-1.png";

const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);
const showPassword = ref(false);
const isDark = ref(document.documentElement.classList.contains("dark"));
const offlineUnlockAvailable = ref(false);

const router = useRouter();
const auth = useAuthStore();

function updateOfflineUnlockAvailability() {
    offlineUnlockAvailable.value =
        auth.offlineUnlockRequired &&
        (!navigator.onLine || serverUnavailable.value);
}

const serverUnavailable = ref(false);

function updateConnection() {
    updateOfflineUnlockAvailability();
}

onMounted(() => {
    updateOfflineUnlockAvailability();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
});

onBeforeUnmount(() => {
    window.removeEventListener("online", updateConnection);
    window.removeEventListener("offline", updateConnection);
});

function toggleTheme() {
    isDark.value = !isDark.value;
    document.documentElement.classList.toggle("dark", isDark.value);
    localStorage.setItem("theme", isDark.value ? "dark" : "light");
}

async function onLogin() {
    error.value = "";

    if (!email.value || !password.value) {
        error.value = "Veuillez renseigner votre email et votre mot de passe.";
        return;
    }

    loading.value = true;
    serverUnavailable.value = false;
    offlineUnlockAvailable.value = false;

    try {
        await auth.login(email.value, password.value);
        await router.push(
            auth.offlinePinSetupRequired ? "/offline-access" : "/"
        );
    } catch (e) {
        if (!e.response || e.code === "ERR_NETWORK") {
            serverUnavailable.value = true;
            error.value =
                "Impossible de joindre le serveur. Vérifiez votre connexion. " +
                (auth.offlineUnlockRequired
                    ? "Vous pouvez ouvrir votre espace avec le code PIN de cette tablette."
                    : "La connexion hors ligne n’est pas configurée sur cette tablette.");
            updateOfflineUnlockAvailability();
        } else {
            error.value =
                e.response?.data?.message ||
                "Email ou mot de passe incorrect.";
        }
    } finally {
        loading.value = false;
    }
}
</script>

<style scoped>
.auth-page {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    min-height: 100svh;
    padding: 1.5rem clamp(1rem, 4vw, 3.5rem) 4rem;
    background:
        radial-gradient(circle at 10% 12%, rgb(219 234 254 / 0.8), transparent 32%),
        radial-gradient(circle at 90% 90%, rgb(224 231 255 / 0.7), transparent 35%),
        #f1f5f9;
}

.auth-header {
    display: flex;
    width: min(100%, 1120px);
    align-items: center;
    justify-content: flex-end;
    gap: 1rem;
    margin: 0 auto;
}

.header-actions {
    display: flex;
    align-items: center;
}

.theme-toggle {
    display: inline-flex;
    min-height: 2.6rem;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: 1px solid #dbe3ee;
    border-radius: 0.7rem;
    background: rgb(255 255 255 / 82%);
    padding: 0.55rem 0.8rem;
    color: #334155;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 650;
    cursor: pointer;
    transition: background 150ms ease, border-color 150ms ease, transform 150ms ease;
}

.theme-toggle:hover {
    transform: translateY(-1px);
    border-color: #94a3b8;
    background: #fff;
}

.theme-toggle:focus-visible {
    outline: 3px solid rgb(37 99 235 / 30%);
    outline-offset: 2px;
}

.auth-card {
    width: min(100%, 480px);
    margin: auto;
    overflow: hidden;
    border: 1px solid #e2e8f0;
    border-radius: 1.4rem;
    background: #ffffff;
    box-shadow: 0 28px 80px rgb(15 23 42 / 0.14);
}

.auth-content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 3rem clamp(2rem, 5vw, 4.5rem);
}

.card-brand {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 2rem;
    color: #0f172a;
    font-size: 1.15rem;
    font-weight: 800;
    letter-spacing: 0.03em;
}

.card-brand img {
    display: block;
    width: 3.5rem;
    height: 2.5rem;
    object-fit: contain;
}

.auth-heading {
    margin-bottom: 2.25rem;
}

.eyebrow {
    margin: 0 0 0.55rem;
    color: #2563eb;
    font-size: 0.75rem;
    font-weight: 750;
    letter-spacing: 0.09em;
    text-transform: uppercase;
}

h1 {
    margin: 0;
    color: #0f172a;
    font-size: clamp(1.7rem, 3vw, 2.15rem);
    font-weight: 750;
    letter-spacing: -0.04em;
    line-height: 1.2;
}

.auth-heading p:last-child {
    max-width: 30rem;
    margin: 0.7rem 0 0;
    color: #64748b;
    font-size: 0.95rem;
    line-height: 1.6;
}

.login-form {
    display: grid;
    gap: 1.2rem;
}

.field {
    display: grid;
    gap: 0.45rem;
}

.field label {
    color: #334155;
    font-size: 0.85rem;
    font-weight: 650;
}

.field input {
    width: 100%;
    min-height: 3.25rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.7rem;
    background: #ffffff;
    padding: 0.75rem 0.85rem;
    color: #0f172a;
    font-size: 0.9rem;
    outline: none;
    transition: border-color 150ms ease, box-shadow 150ms ease;
}

.field input::placeholder {
    color: #94a3b8;
}

.field input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 4px rgb(37 99 235 / 0.12);
}

.field input:disabled {
    cursor: not-allowed;
    background: #f8fafc;
}

.password-input-wrap {
    position: relative;
}

.password-input-wrap input {
    padding-right: 3rem;
}

.password-toggle {
    position: absolute;
    top: 50%;
    right: 0.75rem;
    display: grid;
    width: 2rem;
    height: 2rem;
    place-items: center;
    transform: translateY(-50%);
    border: 0;
    border-radius: 0.4rem;
    background: transparent;
    padding: 0;
    color: #64748b;
    cursor: pointer;
}

.password-toggle:hover:not(:disabled) {
    color: #2563eb;
}

.password-toggle:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
}

.password-toggle:disabled {
    cursor: not-allowed;
    opacity: 0.6;
}

.error-message {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    border: 1px solid #fecaca;
    border-radius: 0.6rem;
    background: #fef2f2;
    padding: 0.75rem;
    color: #b91c1c;
    font-size: 0.82rem;
    line-height: 1.4;
}

.error-icon {
    display: inline-flex;
    width: 1.15rem;
    height: 1.15rem;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #dc2626;
    color: #ffffff;
    font-size: 0.75rem;
    font-weight: 800;
}

.forgot-password,
.offline-unlock-link {
    display: block;
    margin-top: 0.85rem;
    color: #2563eb;
    font-size: 0.85rem;
    font-weight: 650;
    text-align: center;
    text-decoration: none;
}

.forgot-password:hover,
.offline-unlock-link:hover {
    color: #1d4ed8;
    text-decoration: underline;
}



.submit-button {
    display: inline-flex;
    width: 100%;
    min-height: 3.25rem;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    border: 0;
    border-radius: 0.7rem;
    background: #2563eb;
    padding: 0.75rem 1rem;
    color: #ffffff;
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 150ms ease, transform 150ms ease;
}

.submit-button:hover:not(:disabled) {
    background: #1d4ed8;
    transform: translateY(-1px);
}

.submit-button:disabled {
    cursor: not-allowed;
    opacity: 0.7;
}

.button-spinner {
    width: 1rem;
    height: 1rem;
    border: 2px solid rgb(255 255 255 / 0.45);
    border-top-color: #ffffff;
    border-radius: 50%;
    animation: spin 0.75s linear infinite;
}

.security-note {
    margin: 1.25rem 0 0;
    color: #94a3b8;
    font-size: 0.75rem;
    text-align: center;
}

.page-footer {
    position: absolute;
    right: 1rem;
    bottom: 1rem;
    left: 1rem;
    margin: 0;
    color: #64748b;
    font-size: 0.75rem;
    text-align: center;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

:global(html.dark .auth-page) {
    background:
        radial-gradient(circle at 15% 10%, rgb(30 58 138 / 0.35), transparent 34%),
        radial-gradient(circle at 90% 85%, rgb(49 46 129 / 0.3), transparent 36%),
        #0b1220;
}

:global(html.dark .theme-toggle) {
    border-color: #334155;
    background: #151e2e;
    color: #e2e8f0;
}

:global(html.dark .theme-toggle:hover) {
    border-color: #64748b;
    background: #1e293b;
}

:global(html.dark .auth-card) {
    border-color: #2b374a;
    background: #151e2e;
}

:global(html.dark .auth-content) {
    background: #151e2e;
}

:global(html.dark .card-brand) {
    color: #e5eaf2;
}

:global(html.dark .auth-heading h1),
:global(html.dark .field label) {
    color: #e5eaf2;
}

:global(html.dark .auth-heading p:last-child) {
    color: #9aa8bb;
}

:global(html.dark .field input) {
    border-color: #3b4960;
    background: #111a29;
    color: #e5eaf2;
}

:global(html.dark .field input:disabled) {
    background: #1b2637;
}

:global(html.dark .password-toggle) {
    color: #94a3b8;
}

:global(html.dark .password-toggle:hover:not(:disabled)) {
    color: #93c5fd;
}

:global(html.dark .password-toggle:focus-visible) {
    outline-color: #93c5fd;
}

:global(html.dark .forgot-password),
:global(html.dark .offline-unlock-link) {
    color: #93c5fd;
}

:global(html.dark .page-footer) {
    color: #94a3b8;
}

@media (max-width: 720px) {
    .auth-page {
        padding: 1rem 1rem 3.5rem;
    }

    .auth-card {
        margin: auto;
    }

    .auth-content {
        padding: 2rem clamp(1.25rem, 7vw, 2.5rem);
    }

    .auth-heading {
        margin-bottom: 1.75rem;
    }

    h1 {
        font-size: clamp(1.65rem, 6vw, 2rem);
    }

    /* Empêche le zoom automatique iOS sur les champs (nécessite font-size >= 16px) */
    .field input {
        font-size: 16px;
        min-height: 2.9rem;
    }

    .page-footer {
        bottom: 0.75rem;
        font-size: 0.68rem;
    }
}

/* Très petits écrans (iPhone SE et similaires) */
@media (max-width: 380px) {
    .auth-content {
        padding: 1.5rem 1rem 3.5rem;
    }

    .eyebrow {
        font-size: 0.68rem;
    }

    h1 {
        font-size: 1.4rem;
    }

    .submit-button,
    .field input {
        min-height: 2.9rem;
    }

    .theme-toggle {
        width: 2.4rem;
        padding: 0;
    }

    .theme-toggle span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
    }
}
</style>

<template>
    <div class="page">
        <header class="page-header">
            <div>
                <h1>Synchronisation</h1>
                <p class="subtitle">
                    Gérez les opérations enregistrées hors ligne sur cet appareil.
                </p>
            </div>
            <div class="header-actions">
                <button
                    type="button"
                    class="prepare-button"
                    :disabled="!canPrepareOffline"
                    @click="prepareOffline"
                >
                    {{ preparing ? "Préparation…" : "Préparer hors ligne" }}
                </button>
                <button
                    type="button"
                    class="sync-button"
                    :disabled="!canSynchronize"
                    @click="synchronizeNow"
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M20 7v5h-5"/>
                        <path d="M4 17v-5h5"/>
                        <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12"/>
                        <path d="M18.4 15a7 7 0 0 1-11.6 2L4 12"/>
                    </svg>
                    {{ isSyncing ? "Synchronisation…" : "Synchroniser maintenant" }}
                </button>
            </div>
        </header>

        <div
            v-if="preparationMessage"
            :class="['notice', preparationFailed ? 'notice-error' : '']"
            role="status"
        >
            {{ preparationMessage }}
        </div>
        <div v-if="queueError" class="notice notice-error" role="alert">
            {{ queueError }}
            <button type="button" class="retry-button" @click="refreshQueue">
                Réessayer
            </button>
        </div>

        <div v-if="!online" class="notice">
            Vous êtes hors ligne. Les opérations seront synchronisées au retour du réseau.
        </div>
        <div v-else-if="auth.offlineOnly" class="notice">
            Reconnectez-vous à votre compte pour synchroniser les opérations conservées.
        </div>
        <div v-else-if="blockedCount" class="notice notice-warning">
            Certaines opérations ont été refusées par le serveur. Vérifiez leur détail ci-dessous.
        </div>
        <div v-else-if="isSyncing" class="notice">
            Synchronisation des opérations en cours…
        </div>

        <section class="summary-grid" aria-label="Résumé des opérations">
            <article class="summary-card">
                <span>En attente</span>
                <strong>{{ operations.length }}</strong>
            </article>
            <article class="summary-card">
                <span>À synchroniser</span>
                <strong>{{ syncableCount }}</strong>
            </article>
            <article class="summary-card summary-blocked">
                <span>À résoudre</span>
                <strong>{{ blockedCount }}</strong>
            </article>
        </section>

        <section class="queue-card" aria-labelledby="queue-title">
            <div class="queue-heading">
                <div>
                    <h2 id="queue-title">Opérations en attente</h2>
                    <p class="subtitle">Le compteur du menu indique le nombre total de cette file.</p>
                </div>
                <span class="queue-total">{{ operations.length }}</span>
            </div>

            <div v-if="loading" class="empty-state">Chargement de la file…</div>
            <div v-else-if="!operations.length && !queueError" class="empty-state">
                Aucune opération en attente de synchronisation.
            </div>
            <ul v-else class="operation-list">
                <li v-for="operation in operations" :key="operation.id" class="operation">
                    <span :class="['status-dot', `status-${operation.status}`]" aria-hidden="true"></span>
                    <div class="operation-content">
                        <div class="operation-heading">
                            <strong>{{ operationLabel(operation) }}</strong>
                            <span :class="['status-label', `status-label-${operation.status}`]">
                                {{ statusLabel(operation.status) }}
                            </span>
                        </div>
                        <code>{{ operation.method }} {{ operation.url }}</code>
                        <p v-if="operation.lastError" class="operation-error">
                            {{ operation.lastError }}
                        </p>
                        <time :datetime="new Date(operation.createdAt).toISOString()">
                            Ajoutée le {{ formatDate(operation.createdAt) }}
                        </time>
                    </div>
                </li>
            </ul>
        </section>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useAuthStore } from "../stores/auth.store.js";
import { getOfflineOwnerId, offlineDb } from "../offline/offline-db.js";
import { prepareOfflineData } from "../offline/offline-api.js";
import api from "../service/api.js";

const auth = useAuthStore();
const online = ref(navigator.onLine);
const operations = ref([]);
const loading = ref(true);
const syncing = ref(false);
const queueError = ref("");
const preparing = ref(false);
const preparationMessage = ref("");
const preparationFailed = ref(false);

const blockedCount = computed(() =>
    operations.value.filter((operation) => operation.status === "blocked").length
);
const isSyncing = computed(() =>
    syncing.value || operations.value.some((operation) => operation.status === "syncing")
);

const syncableCount = computed(() => {
    let count = 0;
    for (const operation of operations.value) {
        if (operation.status === "blocked") break;
        if (operation.status === "pending") count += 1;
    }
    return count;
});

const canSynchronize = computed(() =>
    online.value &&
    Boolean(auth.token) &&
    !auth.offlineOnly &&
    syncableCount.value > 0 &&
    !isSyncing.value
);

const canPrepareOffline = computed(() =>
    online.value &&
    Boolean(auth.token) &&
    !auth.offlineOnly &&
    !preparing.value
);

async function refreshQueue() {
    try {
        const ownerId = getOfflineOwnerId();
        operations.value = ownerId
            ? await offlineDb.pendingOperations
                .where("ownerId")
                .equals(ownerId)
                .sortBy("createdAt")
            : [];
        queueError.value = "";
    } catch (error) {
        queueError.value = error.message || "Impossible de lire la file de synchronisation.";
    } finally {
        loading.value = false;
    }
}

function synchronizeNow() {
    if (canSynchronize.value) {
        window.dispatchEvent(new Event("voamami-request-sync"));
    }
}

async function prepareOffline() {
    if (!canPrepareOffline.value) return;

    preparing.value = true;
    preparationMessage.value = "";
    preparationFailed.value = false;
    try {
        const result = await prepareOfflineData(api);
        if (result.failures.length) {
            preparationFailed.value = true;
            const firstFailure = result.failures[0];
            preparationMessage.value =
                `${result.cachedCount} chargement(s) réussi(s), ${result.failures.length} échec(s). ` +
                `${firstFailure.label} : ${firstFailure.message}`;
        } else {
            preparationMessage.value =
                `Données hors ligne prêtes : ${result.sessionCount} séance(s) ouverte(s), ` +
                `${result.cachedCount} réponse(s) conservée(s) sur cette tablette et ce navigateur.`;
        }
    } catch (error) {
        preparationFailed.value = true;
        preparationMessage.value =
            error.message || "Impossible de préparer les données hors ligne.";
    } finally {
        preparing.value = false;
    }
}

function updateConnection() {
    online.value = navigator.onLine;
}

function handleSyncStarted() {
    syncing.value = true;
}

function handleSyncFinished() {
    syncing.value = false;
    refreshQueue();
}

function statusLabel(status) {
    if (status === "blocked") return "À résoudre";
    if (status === "syncing") return "En cours";
    return "À synchroniser";
}

function operationLabel(operation) {
    const url = operation.url || "";
    if (url.includes("presences")) return "Présence";
    if (url.includes("epargnes")) return "Épargne";
    if (url.includes("credits")) return "Crédit";
    if (url.includes("remboursements")) return "Remboursement";
    if (url.includes("penalites")) return "Pénalité";
    if (url.includes("cotisations")) return "Cotisation sociale";
    if (url.includes("aides")) return "Aide sociale";
    return "Opération";
}

function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "date inconnue"
        : date.toLocaleString("fr-FR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
}

function handleQueueChanged() {
    refreshQueue();
}

onMounted(() => {
    refreshQueue();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    window.addEventListener("voamami-offline-data-changed", handleQueueChanged);
    window.addEventListener("voamami-sync-started", handleSyncStarted);
    window.addEventListener("voamami-sync-finished", handleSyncFinished);
});

watch(
    () => [auth.token, auth.offlineOnly],
    refreshQueue
);

onBeforeUnmount(() => {
    window.removeEventListener("online", updateConnection);
    window.removeEventListener("offline", updateConnection);
    window.removeEventListener("voamami-offline-data-changed", handleQueueChanged);
    window.removeEventListener("voamami-sync-started", handleSyncStarted);
    window.removeEventListener("voamami-sync-finished", handleSyncFinished);
});
</script>

<style scoped>
.page {
    max-width: 1050px;
    margin: 0 auto;
    color: #1e293b;
}

.page-header,
.queue-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
}

.page-header { margin-bottom: 1.5rem; }
.header-actions { display: flex; flex-wrap: wrap; gap: 0.65rem; }
h1 { margin: 0; color: #0f172a; font-size: 1.5rem; }
h2 { margin: 0; color: #0f172a; font-size: 1.1rem; }
.subtitle { margin: 0.35rem 0 0; color: #64748b; }

.sync-button {
    display: inline-flex;
    min-height: 42px;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.6rem 1rem;
    border: 0;
    border-radius: 8px;
    background: #2563eb;
    color: #fff;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
}

.sync-button:hover:not(:disabled) { background: #1d4ed8; }
.sync-button:disabled { cursor: not-allowed; opacity: 0.55; }

.prepare-button {
    min-height: 42px;
    padding: 0.6rem 1rem;
    border: 1px solid #2563eb;
    border-radius: 8px;
    background: #fff;
    color: #1d4ed8;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
}
.prepare-button:hover:not(:disabled) { background: #eff6ff; }
.prepare-button:disabled { cursor: not-allowed; opacity: 0.55; }

.notice {
    margin-bottom: 1rem;
    padding: 0.8rem 1rem;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
    background: #eff6ff;
    color: #1e3a8a;
}

.notice-error,
.notice-warning {
    border-color: #fde68a;
    background: #fffbeb;
    color: #854d0e;
}

.notice-error { border-color: #fecaca; background: #fef2f2; color: #991b1b; }
.retry-button { margin-left: 0.75rem; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }

.summary-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1rem;
    margin-bottom: 1.25rem;
}

.summary-card,
.queue-card {
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 2px 8px rgb(15 23 42 / 4%);
}

.summary-card { display: flex; flex-direction: column; gap: 0.4rem; padding: 1rem; }
.summary-card span { color: #64748b; font-size: 0.85rem; }
.summary-card strong { color: #0f172a; font-size: 1.6rem; }
.summary-blocked strong { color: #b45309; }

.queue-card { overflow: hidden; }
.queue-heading { align-items: center; padding: 1.1rem 1.25rem; border-bottom: 1px solid #e2e8f0; }
.queue-total { min-width: 2rem; padding: 0.15rem 0.55rem; border-radius: 999px; background: #dbeafe; color: #1d4ed8; font-weight: 700; text-align: center; }
.empty-state { padding: 2rem 1rem; color: #64748b; text-align: center; }
.operation-list { margin: 0; padding: 0; list-style: none; }
.operation { display: flex; gap: 0.8rem; padding: 1rem 1.25rem; border-bottom: 1px solid #f1f5f9; }
.operation:last-child { border-bottom: 0; }
.operation-content { min-width: 0; flex: 1; }
.operation-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.operation-heading strong { color: #0f172a; }
.operation code { display: block; margin-top: 0.3rem; color: #64748b; font-size: 0.8rem; overflow-wrap: anywhere; }
.operation time { display: block; margin-top: 0.35rem; color: #94a3b8; font-size: 0.75rem; }
.operation-error { margin: 0.45rem 0 0; color: #b91c1c; font-size: 0.85rem; }
.status-dot { width: 0.65rem; height: 0.65rem; flex: 0 0 auto; margin-top: 0.35rem; border-radius: 50%; background: #f59e0b; }
.status-dot.status-syncing { background: #2563eb; }
.status-dot.status-blocked { background: #dc2626; }
.status-label { flex: 0 0 auto; padding: 0.15rem 0.5rem; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 0.75rem; font-weight: 650; }
.status-label-syncing { background: #dbeafe; color: #1d4ed8; }
.status-label-blocked { background: #fee2e2; color: #991b1b; }

:global(html.dark) .summary-card,
:global(html.dark) .queue-card { border-color: #2b374a; background: #151e2e; }
:global(html.dark) h1,
:global(html.dark) h2,
:global(html.dark) .summary-card strong,
:global(html.dark) .operation-heading strong { color: #e5eaf2; }
:global(html.dark) .summary-card span,
:global(html.dark) .operation code { color: #9aa8bb; }
:global(html.dark) .queue-heading,
:global(html.dark) .operation { border-color: #2b374a; }
:global(html.dark) .notice { border-color: #2b4668; background: #172b48; color: #bfdbfe; }
:global(html.dark) .notice-warning { border-color: #6b4d1f; background: #332714; color: #fcd34d; }
:global(html.dark) .notice-error { border-color: #713f46; background: #351f2a; color: #fecaca; }

@media (max-width: 650px) {
    .page-header { align-items: stretch; flex-direction: column; }
    .header-actions { flex-direction: column; }
    .header-actions button { width: 100%; }
    .summary-grid { gap: 0.5rem; }
    .summary-card { padding: 0.75rem; }
    .summary-card span { font-size: 0.75rem; }
    .summary-card strong { font-size: 1.3rem; }
    .queue-heading { padding: 0.9rem; }
    .operation { padding: 0.9rem; }
}
</style>

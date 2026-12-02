<template>
    <div class="page">
        <div class="page-header">
            <div>
                <h1>Activités génératrices de revenus</h1>
                <p class="subtitle">{{ agrs.length }} AGR enregistré(s)</p>
            </div>
            <router-link to="/agr/nouveau" class="btn-primary">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Nouvel AGR
            </router-link>
        </div>

        <div v-if="loading" class="state-block">
            <div class="spinner"></div>
            <p>Chargement des AGR…</p>
        </div>

        <div v-else-if="error" class="state-block state-error">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <p>{{ error }}</p>
            <button type="button" class="btn-secondary" @click="loadAgrs">Réessayer</button>
        </div>

        <div v-else-if="agrs.length === 0" class="state-block">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
            </svg>
            <p>Aucun AGR enregistré.</p>
            <router-link to="/agr/nouveau" class="btn-primary">Créer le premier AGR</router-link>
        </div>

        <div v-else class="table-wrapper">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Libellé</th>
                        <th>Description</th>
                        <th>Statut</th>
                        <th class="col-actions">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(agr, index) in agrs" :key="agr.id" :class="{ 'row-even': index % 2 === 0 }">
                        <td><code class="code-badge">{{ agr.id }}</code></td>
                        <td class="td-bold">{{ agr.libelle }}</td>
                        <td>{{ agr.description || "—" }}</td>
                        <td>
                            <span :class="['badge', isActive(agr) ? 'badge-actif' : 'badge-inactif']">
                                <span class="badge-dot"></span>
                                {{ isActive(agr) ? "Actif" : "Inactif" }}
                            </span>
                        </td>
                        <td class="col-actions">
                            <div class="actions">
                                <router-link
                                    :to="`/agr/${agr.id}/modifier`"
                                    class="icon-btn icon-btn-edit"
                                    title="Modifier"
                                    :aria-label="`Modifier l’AGR ${agr.libelle}`"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                                    </svg>
                                </router-link>
                                <button
                                    type="button"
                                    class="icon-btn icon-btn-delete"
                                    title="Supprimer"
                                    :aria-label="`Supprimer l’AGR ${agr.libelle}`"
                                    :disabled="deleting"
                                    @click="onDelete(agr)"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <polyline points="3 6 5 6 21 6"/>
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                        <line x1="10" y1="11" x2="10" y2="17"/>
                                        <line x1="14" y1="11" x2="14" y2="17"/>
                                    </svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
    <ConfirmationDialog
        v-model="showDeleteDialog"
        title="Supprimer cet AGR ?"
        :message="selectedAgr ? `Voulez-vous supprimer l’AGR « ${selectedAgr.libelle} » ? Cette action est irréversible.` : ''"
        confirm-label="Supprimer"
        loading-label="Suppression..."
        :loading="deleting"
        @confirm="confirmDelete"
        @update:model-value="onDeleteDialogChange"
    />
</template>

<script setup>
import {
    ref,
    onMounted
} from "vue";

import agrService from "../../service/agr.service.js";
import { useToast } from "../../composables/useToast.js";
import ConfirmationDialog from "../../components/ConfirmationDialog.vue";

const toast = useToast();
const agrs = ref([]);
const loading = ref(true);
const error = ref("");
const showDeleteDialog = ref(false);
const selectedAgr = ref(null);
const deleting = ref(false);

function isActive(agr) {
    return Number(agr.actif) === 1;
}

async function loadAgrs() {
    loading.value = true;
    error.value = "";

    try {
        const { data } = await agrService.getAll();
        const rows = data.data ?? data.agr ?? [];
        if (!Array.isArray(rows)) {
            throw new Error("La réponse du serveur pour les AGR est invalide.");
        }
        agrs.value = rows;
    } catch (e) {
        error.value =
            e.response?.data?.message ||
            "Erreur de chargement des AGR";
        toast.error(error.value);
    } finally {
        loading.value = false;
    }
}

function onDelete(agr) {
    selectedAgr.value = agr;
    showDeleteDialog.value = true;
}

function onDeleteDialogChange(isOpen) {
    showDeleteDialog.value = isOpen;
    if (!isOpen && !deleting.value) selectedAgr.value = null;
}

async function confirmDelete() {
    if (!selectedAgr.value || deleting.value) return;
    const id = selectedAgr.value.id;
    deleting.value = true;
    try {
        await agrService.remove(id);
        agrs.value = agrs.value.filter((agr) => agr.id !== id);
        toast.success("AGR supprimé avec succès.");
        showDeleteDialog.value = false;
        selectedAgr.value = null;
    } catch (e) {
        toast.error(e.response?.data?.message || "Suppression impossible");
    } finally {
        deleting.value = false;
    }
}

onMounted(loadAgrs);
</script>

<style scoped>
.page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 1.5rem;
    color: #1e293b;
}

.page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
}

.page-header h1 {
    margin: 0;
    color: #0f172a;
    font-size: 1.5rem;
    font-weight: 700;
}

.subtitle {
    margin: 0.25rem 0 0;
    color: #64748b;
    font-size: 0.85rem;
}

.btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.55rem 1.1rem;
    border: 0;
    border-radius: 8px;
    background: #2563eb;
    color: #fff;
    font-size: 0.875rem;
    font-weight: 600;
    text-decoration: none;
}

.btn-primary:hover { background: #1d4ed8; }

.btn-secondary {
    padding: 0.45rem 1rem;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    background: #f1f5f9;
    color: #334155;
    font-size: 0.85rem;
    cursor: pointer;
}

.btn-secondary:hover { background: #e2e8f0; }

.state-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 4rem 1rem;
    color: #64748b;
    text-align: center;
}

.state-block p { margin: 0; }
.state-error svg { color: #dc2626; }

.spinner {
    width: 32px;
    height: 32px;
    border: 3px solid #e2e8f0;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.table-wrapper {
    overflow-x: auto;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    background: #fff;
    box-shadow: 0 1px 3px rgb(0 0 0 / 4%);
}

.data-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 700px;
    font-size: 0.875rem;
}

.data-table thead {
    border-bottom: 2px solid #e2e8f0;
    background: #f8fafc;
}

.data-table th {
    padding: 0.75rem 1rem;
    color: #64748b;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
}

.data-table td {
    padding: 0.75rem 1rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
}

.data-table tbody tr { transition: background 0.1s; }
.data-table tbody tr:hover { background: #f8fafc; }
.data-table tbody tr.row-even { background: #fcfcfd; }
.data-table tbody tr.row-even:hover { background: #f1f5f9; }
.data-table tbody tr:last-child td { border-bottom: 0; }

.td-bold { font-weight: 600; }

.code-badge {
    display: inline-block;
    padding: 0.15rem 0.5rem;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    background: #f1f5f9;
    color: #475569;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-size: 0.8rem;
}

.badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
}

.badge-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
}

.badge-actif { background: #dcfce7; color: #166534; }
.badge-inactif { background: #fee2e2; color: #991b1b; }

.col-actions { width: 90px; text-align: right !important; }
.actions {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.35rem;
}

.icon-btn {
    display: inline-flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    border-radius: 6px;
    cursor: pointer;
    text-decoration: none;
    transition: all 0.15s;
}

.icon-btn-edit { color: #2563eb; background: #eff6ff; border-color: #bfdbfe; }
.icon-btn-edit:hover { background: #dbeafe; border-color: #93c5fd; }
.icon-btn-delete { color: #dc2626; background: #fef2f2; border-color: #fecaca; }
.icon-btn-delete:hover:not(:disabled) { background: #fee2e2; border-color: #fca5a5; }
.icon-btn-delete:disabled { cursor: wait; opacity: 0.6; }

@media (max-width: 600px) {
    .page { padding: 1rem; }
}
</style>

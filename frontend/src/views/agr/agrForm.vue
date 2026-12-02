<template>
    <div class="page">
        <div class="page-header">
            <router-link to="/agr" class="back-link" aria-label="Retour à la liste des AGR">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                </svg>
            </router-link>
            <h1>{{ isEdit ? "Modifier l'AGR" : "Nouvel AGR" }}</h1>
        </div>

        <div v-if="loadingForm" class="state-block">
            <div class="spinner"></div>
            <p>Chargement de l’AGR…</p>
        </div>

        <div v-else-if="loadError" class="alert alert-error" role="alert">
            <span>{{ loadError }}</span>
            <button type="button" class="btn-link" @click="loadAgr">Réessayer</button>
        </div>

        <form v-else class="form" @submit.prevent="onSubmit">
            <fieldset class="form-section">
                <legend>Informations sur l’activité</legend>
                <div class="form-field">
                    <label for="agr-libelle">Libellé <span class="req">*</span></label>
                    <input
                        id="agr-libelle"
                        v-model.trim="form.libelle"
                        type="text"
                        required
                        maxlength="100"
                        autocomplete="off"
                        placeholder="Exemple : Élevage de poulets"
                    />
                </div>

                <div class="form-field">
                    <label for="agr-description">Description</label>
                    <textarea
                        id="agr-description"
                        v-model.trim="form.description"
                        rows="4"
                        maxlength="255"
                        placeholder="Description de l'activité"
                    ></textarea>
                </div>

                <label class="checkbox-label">
                    <input v-model="form.actif" type="checkbox" />
                    AGR actif
                </label>
            </fieldset>

            <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>

            <div class="form-actions">
                <button class="btn-primary" type="submit" :disabled="saving">
                    {{ saving ? "Enregistrement…" : "Enregistrer" }}
                </button>
                <router-link to="/agr" class="btn-secondary">Annuler</router-link>
            </div>
        </form>
    </div>
</template>

<script setup>
import {
    reactive,
    ref,
    computed,
    onMounted
} from "vue";

import {
    useRoute,
    useRouter
} from "vue-router";

import agrService from "../../service/agr.service.js";
import { useToast } from "../../composables/useToast.js";

const route = useRoute();
const router = useRouter();
const toast = useToast();

const isEdit = computed(() => {
    return Boolean(route.params.id);
});

const saving = ref(false);
const error = ref("");
const loadingForm = ref(isEdit.value);
const loadError = ref("");

const form = reactive({
    libelle: "",
    description: "",
    actif: true
});



async function loadAgr() {
    if (!isEdit.value) {
        return;
    }

    loadingForm.value = true;
    loadError.value = "";
    try {
        const { data } =
            await agrService.getById(
                route.params.id
            );

        const agr =
            data.data ??
            data.agr ??
            data;

        if (!agr || typeof agr !== "object") {
            throw new Error("AGR introuvable");
        }
        form.libelle = agr.libelle || "";
        form.description = agr.description || "";
        form.actif = Number(agr.actif) === 1;
    } catch (e) {
        loadError.value =
            e.response?.data?.message ||
            "AGR introuvable";
    } finally {
        loadingForm.value = false;
    }
}

async function onSubmit() {
    if (saving.value || loadingForm.value || loadError.value) return;
    saving.value = true;
    error.value = "";

    try {
        const payload = {
            libelle: form.libelle,
            description:
                form.description || null,
            actif: form.actif ? 1 : 0
        };

        if (isEdit.value) {
            await agrService.update(
                route.params.id,
                payload
            );
            toast.success("AGR modifié avec succès.");
        } else {
            await agrService.create(payload);
            toast.success("AGR créé avec succès.");
        }

        await router.push("/agr");
    } catch (e) {
        console.error(
            "Erreur enregistrement AGR :",
            e.response?.data || e
        );

        error.value =
            e.response?.data?.message ||
            "Erreur d'enregistrement de l'AGR";
    } finally {
        saving.value = false;
    }
}

onMounted(loadAgr);
</script>

<style scoped>
.page {
    max-width: 720px;
    margin: 0 auto;
    padding: 1.5rem;
    color: #1e293b;
}

.page-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.75rem;
}

.page-header h1 {
    margin: 0;
    color: #0f172a;
    font-size: 1.35rem;
    font-weight: 700;
}

.back-link {
    display: inline-flex;
    width: 36px;
    height: 36px;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    background: #f1f5f9;
    color: #64748b;
    text-decoration: none;
}

.back-link:hover { background: #e2e8f0; color: #1e293b; }

.form { display: flex; flex-direction: column; gap: 1.25rem; }

.form-section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin: 0;
    padding: 1.25rem;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    background: #fff;
    box-shadow: 0 1px 2px rgb(0 0 0 / 3%);
}

.form-section legend {
    padding: 0 0.5rem;
    color: #64748b;
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

.form-field { display: flex; flex-direction: column; gap: 0.4rem; }
.form-field label { color: #334155; font-size: 0.875rem; font-weight: 600; }
.req { color: #dc2626; }

.form-field input,
.form-field textarea {
    width: 100%;
    padding: 0.65rem 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #fff;
    color: #1e293b;
    font: inherit;
}

.form-field input:focus,
.form-field textarea:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgb(37 99 235 / 12%);
}

.checkbox-label {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: #334155;
    font-size: 0.875rem;
    font-weight: 600;
}

.checkbox-label input { width: 1rem; height: 1rem; accent-color: #2563eb; }

.state-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    padding: 4rem 1rem;
    color: #64748b;
}

.spinner {
    width: 32px;
    height: 32px;
    border: 3px solid #e2e8f0;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.alert {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border-radius: 8px;
    font-size: 0.875rem;
}

.alert-error { border: 1px solid #fecaca; background: #fef2f2; color: #991b1b; }

.btn-link {
    margin-left: auto;
    border: 0;
    background: none;
    color: #2563eb;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    text-decoration: underline;
}

.form-actions { display: flex; align-items: center; gap: 0.75rem; }

.btn-primary,
.btn-secondary {
    display: inline-flex;
    min-height: 40px;
    align-items: center;
    justify-content: center;
    padding: 0.55rem 1rem;
    border: 0;
    border-radius: 8px;
    font: inherit;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
}

.btn-primary { background: #2563eb; color: #fff; }
.btn-primary:hover:not(:disabled) { background: #1d4ed8; }
.btn-primary:disabled { cursor: wait; opacity: 0.65; }
.btn-secondary { background: #f1f5f9; color: #334155; }
.btn-secondary:hover { background: #e2e8f0; }

@media (max-width: 600px) {
    .page { padding: 1rem; }
    .form-actions { align-items: stretch; flex-direction: column; }
}
</style>

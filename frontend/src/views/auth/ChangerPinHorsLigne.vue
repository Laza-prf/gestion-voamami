<template>
    <section class="page">
        <header class="page-header">
            <div>
                <p class="eyebrow">Sécurité tablette</p>
                <h1>Modifier le code PIN hors ligne</h1>
                <p class="description">
                    Ce code est associé à votre profil sur cette tablette.
                    Il ne modifie pas le mot de passe de votre compte.
                </p>
            </div>
        </header>

        <form class="pin-card" @submit.prevent="save">
            <label>
                Code PIN actuel
                <input
                    v-model="currentPin"
                    type="password"
                    inputmode="numeric"
                    autocomplete="current-password"
                    pattern="[0-9]{6}"
                    maxlength="6"
                    required
                />
            </label>
            <label>
                Nouveau code PIN (6 chiffres)
                <input
                    v-model="newPin"
                    type="password"
                    inputmode="numeric"
                    autocomplete="new-password"
                    pattern="[0-9]{6}"
                    maxlength="6"
                    required
                />
            </label>
            <label>
                Confirmer le nouveau code PIN
                <input
                    v-model="confirmation"
                    type="password"
                    inputmode="numeric"
                    autocomplete="new-password"
                    pattern="[0-9]{6}"
                    maxlength="6"
                    required
                />
            </label>

            <p v-if="message" :class="['message', { success }]" role="status">
                {{ message }}
            </p>
            <button type="submit" class="button" :disabled="saving">
                {{ saving ? "Enregistrement…" : "Modifier le code PIN" }}
            </button>
        </form>
    </section>
</template>

<script setup>
import { ref } from "vue";
import { useAuthStore } from "../../stores/auth.store.js";
import { changeOfflinePin } from "../../offline/offline-security.js";

const auth = useAuthStore();
const currentPin = ref("");
const newPin = ref("");
const confirmation = ref("");
const message = ref("");
const success = ref(false);
const saving = ref(false);

async function save() {
    message.value = "";
    success.value = false;

    if (!/^\d{6}$/.test(currentPin.value) || !/^\d{6}$/.test(newPin.value)) {
        message.value = "Les codes PIN doivent contenir exactement 6 chiffres.";
        return;
    }
    if (newPin.value !== confirmation.value) {
        message.value = "Les deux nouveaux codes PIN ne correspondent pas.";
        return;
    }
    if (currentPin.value === newPin.value) {
        message.value = "Choisissez un nouveau code PIN différent de l’actuel.";
        return;
    }

    saving.value = true;
    try {
        await changeOfflinePin(auth.user.id, currentPin.value, newPin.value);
        currentPin.value = "";
        newPin.value = "";
        confirmation.value = "";
        success.value = true;
        message.value = "Le code PIN de cette tablette a été modifié.";
    } catch (error) {
        message.value = error.message || "Impossible de modifier le code PIN.";
    } finally {
        saving.value = false;
    }
}
</script>

<style scoped>
.page {
    max-width: 46rem;
    margin: 0 auto;
}

.page-header {
    margin-bottom: 1.25rem;
}

.eyebrow {
    margin: 0 0 0.35rem;
    color: var(--voa-primary);
    font-size: 0.75rem;
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

h1 {
    margin: 0;
    color: var(--voa-text);
}

.description {
    color: var(--voa-muted);
    line-height: 1.5;
}

.pin-card {
    display: grid;
    gap: 1rem;
    padding: 1.5rem;
    border: 1px solid var(--voa-border);
    border-radius: 0.9rem;
    background: var(--voa-surface);
}

label {
    display: grid;
    gap: 0.45rem;
    color: var(--voa-text);
    font-weight: 650;
}

input {
    min-height: 2.8rem;
    border: 1px solid var(--voa-border);
    border-radius: 0.5rem;
    padding: 0.65rem 0.75rem;
    background: var(--voa-bg);
    color: var(--voa-text);
    font: inherit;
    letter-spacing: 0.25em;
}

.button {
    min-height: 2.8rem;
    border: 0;
    border-radius: 0.5rem;
    padding: 0.65rem 0.9rem;
    background: #2563eb;
    color: #fff;
    font: inherit;
    font-weight: 700;
}

.button:disabled {
    cursor: wait;
    opacity: 0.7;
}

.message {
    margin: 0;
    color: #b91c1c;
}

.message.success {
    color: #15803d;
}
</style>

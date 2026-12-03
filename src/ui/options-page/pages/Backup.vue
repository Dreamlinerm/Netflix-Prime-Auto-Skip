<script setup lang="ts">
import { useI18n } from "vue-i18n"

const { t } = useI18n()
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)

async function resetAddon() {
	if (confirm(t("resetConfirm"))) {
		await browser.storage.local.clear()
		await browser.storage.sync.clear()
		// settings.value = defaultSettings
		location.reload()
	}
}
let file = new Blob([JSON.stringify(settings.value)], { type: "text/json" })
const href = URL.createObjectURL(file)

function replaceSettings(event: Event) {
	const input = event.target as HTMLInputElement
	const file = input.files?.[0]
	if (file === undefined || file.type !== "application/json") {
		alert(t("invalidJson"))
		return
	} else {
		const reader = new FileReader()
		reader.addEventListener("load", (e) => {
			try {
				const data = JSON.parse(e.target?.result as string)
				settings.value = data
				alert(t("settingsImported"))
				input.value = ""
			} catch (e) {
				alert(t("invalidJson"))
				return
			}
		})
		reader.readAsText(file)
	}
}
</script>

<template>
	<main class="backup-page">
		<h1>{{ $t("backup") }}</h1>
		<section class="advanced-setting-card backup-card">
			<header class="backup-heading">
				<div class="backup-heading-icon">
					<i-mdi-database />
				</div>
				<h2 class="advanced-setting-title">{{ $t("importSettings") }}</h2>
			</header>

			<div class="backup-actions">
				<div class="backup-action-row justify-end">
					<a
						class="btn btn-secondary gap-2 rounded-xl"
						:href="href"
						download="settings.json"
					>
						<i-mdi-download />
						{{ $t("saveSettings") }}
					</a>
				</div>

				<label class="backup-action-row">
					<div class="backup-action-icon">
						<i-mdi-upload />
					</div>
					<span class="backup-action-label">{{ $t("uploadSettings") }}</span>
					<input
						type="file"
						name="settings"
						accept="text/json"
						class="file-input file-input-bordered w-full max-w-sm"
						@change="replaceSettings"
					/>
				</label>
			</div>

			<div class="backup-reset">
				<button
					class="btn btn-error rounded-xl"
					@click="resetAddon"
				>
					{{ $t("resetAddon") }}
				</button>
			</div>
		</section>
	</main>
</template>

<style scoped>
@reference "@/assets/base.css";

.backup-page {
	@apply mx-auto flex w-full max-w-3xl flex-col gap-4;
}

.backup-page h1 {
	@apply text-3xl font-bold tracking-tight;
}

.backup-card {
	@apply flex flex-col gap-3 p-6;
}

.backup-heading {
	@apply flex items-center gap-3 pb-2;
}

.backup-heading-icon {
	@apply flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-secondary;
}

.backup-heading-icon svg,
.backup-action-icon svg {
	@apply h-5 w-5;
}

.backup-actions {
	@apply divide-y divide-white/10;
}

.backup-action-row {
	@apply flex flex-wrap items-center gap-4 py-4;
}

.backup-action-icon {
	@apply flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-base-100 text-base-content/70;
}

.backup-action-label {
	@apply min-w-0 flex-1 text-sm font-medium;
}

.backup-reset {
	@apply mt-1 flex justify-end border-t border-error/30 pt-5;
}

@media (max-width: 640px) {
	.backup-card {
		@apply p-4;
	}

	.backup-action-row .file-input {
		@apply max-w-full;
	}
}
</style>

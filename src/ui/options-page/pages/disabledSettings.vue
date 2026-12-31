<script setup lang="ts">
import OptionalPermission from "@/components/OptionalPermission.vue"
import SettingItem from "@/components/SettingItem.vue"
import type { StreamingService as BaseStreamingService } from "@/constants/streamingServices"

const { t } = useI18n()
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)
type StreamingService = BaseStreamingService | "Video"
const settingsCategories: Exclude<StreamingService, "Video">[] = [
	"Amazon",
	"Netflix",
	"Disney",
	"Crunchyroll",
	"HBO",
	"Paramount",
]
const serviceCategories: Exclude<StreamingService, "Video">[] = [
	"Amazon",
	"Netflix",
	"Disney",
	"Crunchyroll",
	"HBO",
	"Paramount",
]

const excludedSettings = new Set(["watchCredits", "epilepsy"])
const sharedServiceSettings = new Set(["skipIntro", "skipCredits", "skipAd", "showRating", "speedSlider", "hideTitles"])

function isDisabledSetting(category: StreamingService, setting: string) {
	if (category !== "Video" && sharedServiceSettings.has(setting)) return false
	const categorySettings = settings.value[category] as Record<string, unknown>
	const value = categorySettings[setting]
	return !excludedSettings.has(setting) && typeof value === "boolean" && !value
}

function isSharedSettingDisabled(setting: string) {
	if (!sharedServiceSettings.has(setting)) return false

	return serviceCategories.some((category) => {
		const categorySettings = settings.value[category] as Record<string, unknown>
		const value = categorySettings[setting]
		return typeof value === "boolean" && !value
	})
}

function getSharedSettingValue(setting: string) {
	return serviceCategories.every((category) => {
		const categorySettings = settings.value[category] as Record<string, unknown>
		const value = categorySettings[setting]
		if (typeof value !== "boolean") return true
		return value
	})
}

function setSharedSettingValue(setting: string, value: boolean) {
	serviceCategories.forEach((category) => {
		const categorySettings = settings.value[category] as Record<string, unknown>
		if (typeof categorySettings[setting] === "boolean") {
			;(settings.value[category] as Record<string, boolean>)[setting] = value
		}
	})
}

function getCategoryTitle(category: Exclude<StreamingService, "Video">) {
	if (category === "Amazon") return "Prime Video"
	if (category === "Disney") return "Disney+"
	return category
}

function getCategoryTitleClass(category: Exclude<StreamingService, "Video">) {
	if (category === "Amazon") return "text-amazon"
	if (category === "Netflix") return "text-netflix"
	if (category === "Disney") return "text-disney"
	if (category === "Crunchyroll") return "text-crunchyroll"
	return ""
}

const disabledSettingsByCategory = computed(() => {
	return settingsCategories
		.map((category) => {
			const disabledSettings = Object.keys(settings.value[category]).filter((setting) =>
				isDisabledSetting(category, setting),
			)

			return {
				category,
				disabledSettings,
			}
		})
		.filter((group) => group.disabledSettings.length > 0)
})

const disabledVideoSettings = computed(() => {
	return Object.keys(settings.value.Video).filter((setting) => isDisabledSetting("Video", setting))
})

const disabledSharedSettings = computed(() => {
	return Array.from(sharedServiceSettings).filter((setting) => isSharedSettingDisabled(setting))
})

const totalDisabledSettings = computed(() => {
	const disabledCategorySettings = disabledSettingsByCategory.value.reduce(
		(sum, group) => sum + group.disabledSettings.length,
		0,
	)
	return disabledCategorySettings + disabledSharedSettings.value.length + disabledVideoSettings.value.length
})

const hasDisabledSetting = computed(
	() =>
		disabledSettingsByCategory.value.length > 0 ||
		disabledSharedSettings.value.length > 0 ||
		disabledVideoSettings.value.length > 0,
)
const router = useRouter()
watch(hasDisabledSetting, (value) => {
	if (!value) router.push("/options-page/SharedSettings")
})
</script>

<template>
	<main>
		<div class="overview-header">
			<h1>{{ $t("disabledSettingsOverviewTitle") }}</h1>
			<p class="description">
				{{
					$t("disabledSettingsOverviewDescription", [
						totalDisabledSettings,
						disabledSettingsByCategory.length + (disabledSharedSettings.length || disabledVideoSettings.length ? 1 : 0),
					])
				}}
			</p>
		</div>

		<OptionalPermission class="mb-4" />
		<div class="category-grid">
			<section
				v-if="disabledSharedSettings.length || disabledVideoSettings.length"
				class="setting-group"
			>
				<div class="category-card-header">
					<h2>{{ $t("sharedSettings") }}</h2>
					<span class="count-badge">{{ disabledSharedSettings.length + disabledVideoSettings.length }}</span>
				</div>

				<SettingItem
					v-for="setting in disabledSharedSettings"
					:key="setting"
					:model-value="getSharedSettingValue(setting)"
					:title="$t(setting + 'Switch')"
					:description="$t(setting + 'Description')"
					@update:model-value="setSharedSettingValue(setting, $event as boolean)"
				/>
				<SettingItem
					v-for="setting in disabledVideoSettings"
					:key="setting"
					v-model="(settings.Video as Record<string, boolean>)[setting]"
					:title="$t(setting + 'Switch')"
					:description="$t(setting + 'Description')"
				/>
			</section>

			<section
				v-for="group in disabledSettingsByCategory"
				:key="group.category"
				class="setting-group"
			>
				<div class="category-card-header">
					<h2 :class="getCategoryTitleClass(group.category)">
						{{ getCategoryTitle(group.category) }}
					</h2>
					<span class="count-badge">{{ group.disabledSettings.length }}</span>
				</div>

				<SettingItem
					v-for="setting in group.disabledSettings"
					:key="setting"
					v-model="(settings[group.category] as Record<string, boolean>)[setting]"
					:title="$t(setting + 'Switch')"
					:description="$t(setting + 'Description')"
				/>
			</section>
		</div>
	</main>
</template>

<style scoped>
@reference "@/assets/base.css";
.overview-header {
	@apply mb-4;
}

.category-grid {
	@apply grid grid-cols-1 gap-3;
}

.category-card-header {
	@apply flex items-center justify-between gap-3 px-5 py-3;
}

.category-card-header h2 {
	@apply m-0 text-base font-semibold;
}

.count-badge {
	@apply inline-flex min-w-7 items-center justify-center rounded-full border border-error/40 bg-error/15 px-2 py-0.5 text-xs font-bold text-error;
}
</style>

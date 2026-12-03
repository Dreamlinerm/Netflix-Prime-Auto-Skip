<template>
	<main>
		<div class="page-title">
			<RouterLinkUp v-if="!advancedSettings" />
			<h1 class="text-crunchyroll">{{ $t("pageSpecificTitle", ["Crunchyroll"]) }}</h1>
		</div>
		<section class="setting-group">
			<SettingItem
				v-for="setting in settingsList"
				:key="setting"
				v-model="settings.Crunchyroll[setting]"
				:title="$t(setting + 'Switch')"
				:description="$t(setting + 'Description')"
				:compact="!advancedSettings"
			/>
			<SettingItem
				:title="$t('crunchyrollDelay')"
				:description="$t('crunchyrollDelayDescription')"
				:compact="!advancedSettings"
			>
				<input
					v-model="settings.General.Crunchyroll_skipTimeout"
					type="number"
					class="input input-sm w-20 shrink-0"
					min="0"
					:aria-label="$t('crunchyrollDelay')"
					@change="setTimeout(($event.target as HTMLInputElement).value)"
				/>
			</SettingItem>
			<SettingItem
				:title="$t('user')"
				:compact="!advancedSettings"
			>
				<div class="flex items-center gap-2">
					<img
						v-if="settings.General.Crunchyroll_profilePicture"
						class="h-8 w-8 rounded-md object-cover"
						alt="profile"
						:src="settings.General.Crunchyroll_profilePicture"
					/>
					<i-mdi-account-circle
						v-else
						class="h-8 w-8 text-base-content/40"
					/>
				</div>
			</SettingItem>
		</section>
	</main>
</template>
<script setup lang="ts">
import SettingItem from "@/components/SettingItem.vue"
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)
const props = defineProps({
	advancedSettings: {
		type: Boolean,
		default: false,
	},
})
const settingsList: Array<
	"skipIntro" | "skipCredits" | "skipAfterCredits" | "releaseCalendar" | "profile" | "bigPlayer"
> = ["skipAfterCredits", "releaseCalendar", "bigPlayer", "profile"]
function setTimeout(num: string | null) {
	const parsed = Number.parseInt(num || "0")
	if (parsed > 0) settings.value.General.Crunchyroll_skipTimeout = parsed
	else settings.value.General.Crunchyroll_skipTimeout = 0
}
</script>

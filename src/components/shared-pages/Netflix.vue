<template>
	<main>
		<div class="page-title">
			<RouterLinkUp v-if="!advancedSettings" />
			<h1 class="text-netflix">{{ $t("pageSpecificTitle", ["Netflix"]) }}</h1>
		</div>
		<section class="setting-group">
			<SettingItem
				v-for="setting in settingsList"
				:key="setting"
				v-model="settings.Netflix[setting]"
				:title="$t(setting + 'Switch')"
				:description="$t(setting + 'Description')"
				:compact="!advancedSettings"
			/>
			<SettingItem
				:title="$t('user')"
				:compact="!advancedSettings"
			>
				<div class="flex items-center gap-2">
					<span class="text-sm capitalize text-base-content/65">{{ settings.General.profileName }}</span>
					<img
						v-if="settings.General.profilePicture"
						class="h-8 w-8 rounded-md object-cover"
						alt="profile"
						:src="settings.General.profilePicture"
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
const settingsList: Array<"skipRecap" | "skipBlocked" | "profile" | "removeGames"> = [
	"skipRecap",
	"skipBlocked",
	"profile",
	"removeGames",
]
</script>

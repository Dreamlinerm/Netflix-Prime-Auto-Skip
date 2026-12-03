<template>
	<main>
		<div class="page-title">
			<RouterLinkUp v-if="!advancedSettings" />
			<h1 class="text-amazon">{{ $t("pageSpecificTitle", ["Prime Video"]) }}</h1>
		</div>
		<section class="setting-group">
			<SettingItem
				v-for="setting in settingsList"
				:key="setting"
				v-model="settings.Amazon[setting]"
				:title="$t(setting + 'Switch')"
				:description="$t(setting + 'Description')"
				:compact="!advancedSettings"
			/>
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

const settingsList: Array<"selfAd" | "filterPaid" | "xray" | "improveUI" | "defaultAudioTrack"> = [
	"selfAd",
	"filterPaid",
	"xray",
	"improveUI",
	"defaultAudioTrack",
]
</script>
<style scoped></style>

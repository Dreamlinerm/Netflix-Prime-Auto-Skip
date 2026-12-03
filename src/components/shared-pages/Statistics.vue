<template>
	<main>
		<div class="page-title">
			<RouterLinkUp v-if="!advancedSettings" />
			<h1>{{ $t("skippedTime").replace(/\s*[:：]\s*$/, "") }}</h1>
		</div>
		<section class="setting-group">
			<SettingItem
				v-for="stat in statistics"
				:key="stat.title"
				:title="stat.title"
				:description="stat.description"
				:compact="!advancedSettings"
			>
				<span class="text-sm font-semibold whitespace-nowrap tabular-nums">{{ stat.value }}</span>
			</SettingItem>
		</section>
	</main>
</template>
<script setup lang="ts">
import SettingItem from "@/components/SettingItem.vue"
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)
const { t } = useI18n()

const statistics = computed(() => {
	const stats = settings.value.Statistics
	return [
		{
			title: t("statisticAd", ["Amazon"]),
			description: t("amazonAdDescription"),
			value: getTimeFormatted(stats.AmazonAdTimeSkipped),
		},
		{
			title: t("statisticAd", ["Netflix"]),
			description: t("netflixAdDescription"),
			value: getTimeFormatted(stats.NetflixAdTimeSkipped),
		},
		{
			title: t("statisticAd", ["Disney"]),
			description: t("disneyAdDescription"),
			value: getTimeFormatted(stats.DisneyAdTimeSkipped),
		},
		{
			title: t("statisticIntro"),
			description: t("statisticIntroDescription"),
			value: getTimeFormatted(stats.IntroTimeSkipped),
		},
		{
			title: t("statisticRecap"),
			description: t("statisticskipRecapDescription"),
			value: getTimeFormatted(stats.RecapTimeSkipped),
		},
		{
			title: t("statisticSegments"),
			description: t("statisticSegmentsDescription"),
			value: stats.SegmentsSkipped,
		},
	]
})

function getTimeFormatted(sec = 0) {
	if (typeof sec !== "number") return "0s"
	let days = Math.floor(sec / 86400)
	let hours = Math.floor((sec % 86400) / 3600)
	let minutes = Math.floor(((sec % 86400) % 3600) / 60)
	let seconds = Math.floor(((sec % 86400) % 3600) % 60)
	let text
	if (days > 0) text = `${days}d ${hours}h ${minutes}m`
	else if (hours > 0) text = `${hours}h ${minutes}m ${seconds}s`
	else if (minutes > 0) text = `${minutes}m ${seconds}s`
	else text = `${seconds}s`
	return text
}
const props = defineProps({
	advancedSettings: {
		type: Boolean,
		default: false,
	},
})
</script>

<template>
	<main>
		<div
			class="flex items-center"
			:class="advancedSettings ? 'mb-5' : ''"
		>
			<RouterLinkUp v-if="!advancedSettings" />
			<h1>
				{{ $t("skippedTime") }}
			</h1>
		</div>
		<section :class="advancedSettings ? 'advanced-setting-card stats-card' : ''">
			<div :class="advancedSettings ? 'advanced-setting-row py-2' : 'py-1 m-0 flex justify-between'">
				<div :class="advancedSettings ? '' : 'tooltip flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("statisticAd", ["Amazon"]) }}</p>
					<template v-if="!advancedSettings">
						<i-mdi-help-circle height="1rem" />
						<div
							class="tooltip-content text-primary-content"
							style="transform: unset; inset: auto auto var(--tt-off) 0%"
						>
							{{ $t("amazonAdDescription") }}
						</div>
					</template>
				</div>
				<p :class="advancedSettings ? 'text-sm font-semibold' : ''">
					{{ getTimeFormatted(settings.Statistics.AmazonAdTimeSkipped) }}
				</p>
			</div>
			<template v-if="advancedSettings">
				<p class="advanced-setting-description border-b border-white/10 pb-3">
					{{ $t("amazonAdDescription") }}
				</p>
			</template>
			<div :class="advancedSettings ? 'advanced-setting-row py-2' : 'py-1 m-0 flex justify-between'">
				<div :class="advancedSettings ? '' : 'tooltip flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("statisticAd", ["Netflix"]) }}</p>
					<template v-if="!advancedSettings">
						<i-mdi-help-circle height="1rem" />
						<div
							class="tooltip-content text-primary-content"
							style="transform: unset; inset: auto auto var(--tt-off) 0%"
						>
							{{ $t("netflixAdDescription") }}
						</div>
					</template>
				</div>
				<p :class="advancedSettings ? 'text-sm font-semibold' : ''">
					{{ getTimeFormatted(settings.Statistics.NetflixAdTimeSkipped) }}
				</p>
			</div>
			<template v-if="advancedSettings">
				<p class="advanced-setting-description border-b border-white/10 pb-3">
					{{ $t("netflixAdDescription") }}
				</p>
			</template>
			<div :class="advancedSettings ? 'advanced-setting-row py-2' : 'py-1 m-0 flex justify-between'">
				<div :class="advancedSettings ? '' : 'tooltip flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("statisticAd", ["Disney"]) }}</p>
					<template v-if="!advancedSettings">
						<i-mdi-help-circle height="1rem" />
						<div
							class="tooltip-content text-primary-content"
							style="transform: unset; inset: auto auto var(--tt-off) 0%"
						>
							{{ $t("disneyAdDescription") }}
						</div>
					</template>
				</div>
				<p :class="advancedSettings ? 'text-sm font-semibold' : ''">
					{{ getTimeFormatted(settings.Statistics.DisneyAdTimeSkipped) }}
				</p>
			</div>
			<template v-if="advancedSettings">
				<p class="advanced-setting-description border-b border-white/10 pb-3">
					{{ $t("disneyAdDescription") }}
				</p>
			</template>
			<div :class="advancedSettings ? 'advanced-setting-row py-2' : 'py-1 m-0 flex justify-between'">
				<div :class="advancedSettings ? '' : 'tooltip flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("statisticIntro") }}</p>
					<template v-if="!advancedSettings">
						<i-mdi-help-circle height="1rem" />
						<div
							class="tooltip-content text-primary-content"
							style="transform: unset; inset: auto auto var(--tt-off) 0%"
						>
							{{ $t("statisticIntroDescription") }}
						</div>
					</template>
				</div>
				<p :class="advancedSettings ? 'text-sm font-semibold' : ''">
					{{ getTimeFormatted(settings.Statistics.IntroTimeSkipped) }}
				</p>
			</div>
			<template v-if="advancedSettings">
				<p class="advanced-setting-description border-b border-white/10 pb-3">
					{{ $t("statisticIntroDescription") }}
				</p>
			</template>
			<div :class="advancedSettings ? 'advanced-setting-row py-2' : 'py-1 m-0 flex justify-between'">
				<div :class="advancedSettings ? '' : 'tooltip flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("statisticRecap") }}</p>
					<template v-if="!advancedSettings">
						<i-mdi-help-circle height="1rem" />
						<div
							class="tooltip-content text-primary-content"
							style="transform: unset; inset: auto auto var(--tt-off) 0%"
						>
							{{ $t("statisticskipRecapDescription") }}
						</div>
					</template>
				</div>
				<p :class="advancedSettings ? 'text-sm font-semibold' : ''">
					{{ getTimeFormatted(settings.Statistics.RecapTimeSkipped) }}
				</p>
			</div>
			<template v-if="advancedSettings">
				<p class="advanced-setting-description border-b border-white/10 pb-3">
					{{ $t("statisticskipRecapDescription") }}
				</p>
			</template>
			<div :class="advancedSettings ? 'advanced-setting-row py-2' : 'py-1 m-0 flex justify-between'">
				<div :class="advancedSettings ? '' : 'tooltip flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("statisticSegments") }}</p>
					<template v-if="!advancedSettings">
						<i-mdi-help-circle height="1rem" />
						<div
							class="tooltip-content text-primary-content"
							style="transform: unset; inset: auto auto var(--tt-off) 0%"
						>
							{{ $t("statisticSegmentsDescription") }}
						</div>
					</template>
				</div>
				<p :class="advancedSettings ? 'text-sm font-semibold' : ''">{{ settings.Statistics.SegmentsSkipped }}</p>
			</div>
			<template v-if="advancedSettings">
				<p class="advanced-setting-description">
					{{ $t("statisticSegmentsDescription") }}
				</p>
			</template>
		</section>
	</main>
</template>
<script setup lang="ts">
const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)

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

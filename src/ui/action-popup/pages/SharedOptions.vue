<template>
	<!-- without the tabs permission, the popup always opens on this page -->
	<OptionalPermission
		compact
		class="mb-3"
	/>
	<div class="page-title">
		<RouterLinkUp />
		<h1 class="min-w-0 leading-tight">{{ $t("sharedPageTitle") }}</h1>
		<a
			class="btn btn-secondary ml-auto shrink-0 gap-2 rounded-xl"
			href="https://streaming.krebber.dev/donate"
			target="_blank"
		>
			<i-mdi-gift class="h-5 w-5" />
			{{ $t("donate") }}
		</a>
	</div>
	<section class="setting-group">
		<SettingItem
			v-model="skipIntro"
			:title="$t('skipIntroSwitch')"
			:description="$t('skipIntroDescription')"
			compact
		/>
		<SettingItem
			v-model="skipCredits"
			:title="$t('skipCreditsSwitch')"
			:description="$t('skipCreditsDescription')"
			compact
		/>
		<SettingItem
			v-model="watchCredits"
			:title="$t('watchCreditsSwitch')"
			:description="$t('watchCreditsDescription')"
			compact
		/>
		<SettingItem
			v-model="blockAds"
			:title="$t('skipAdSwitch')"
			:description="$t('skipAdDescription')"
			compact
		/>
	</section>
	<section class="setting-group">
		<SettingItem
			v-model="speedSlider"
			:title="$t('speedSliderSwitch')"
			:description="$t('speedSliderDescription')"
			compact
		/>
		<SettingItem
			v-model="settings.Video.playOnFullScreen"
			:title="$t('playOnFullScreenSwitch')"
			:description="$t('playOnFullScreenDescription')"
			compact
		/>
		<SettingItem
			v-model="settings.Video.doubleClick"
			:title="$t('doubleClickSwitch')"
			:description="$t('doubleClickDescription')"
			compact
		/>
		<SettingItem
			v-model="settings.Video.scrollVolume"
			:title="$t('scrollVolumeSwitch')"
			:description="$t('scrollVolumeDescription')"
			compact
		/>
	</section>
	<section class="setting-group">
		<SettingItem
			v-model="hideTitles"
			:title="$t('hideTitlesSwitch')"
			:description="$t('hideTitlesDescription')"
			compact
		/>
		<SettingItem
			v-model="showRating"
			:title="$t('showRatingSwitch')"
			:description="$t('showRatingDescription')"
			compact
		/>
		<SettingItem
			v-model="settings.Video.showYear"
			:title="$t('showYearSwitch')"
			:description="$t('showYearDescription')"
			compact
		/>
	</section>
	<a
		href="https://www.themoviedb.org"
		target="_blank"
		class="mx-auto mt-3 block w-fit opacity-70 hover:opacity-100"
	>
		<img
			src="@assets/TMDB.svg"
			alt="TMDB"
			class="h-3"
		/>
	</a>
</template>
<script setup lang="ts">
import OptionalPermission from "@/components/OptionalPermission.vue"
import SettingItem from "@/components/SettingItem.vue"
import { streamingServices } from "@/constants/streamingServices"

const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)

const skipIntro = computed({
	get: () => streamingServices.every((service) => settings.value[service].skipIntro),
	set: (value) => {
		streamingServices.forEach((service) => {
			settings.value[service].skipIntro = value
		})
	},
})

const skipCredits = computed({
	get: () => streamingServices.every((service) => settings.value[service]?.skipCredits ?? true),
	set: (value) => {
		streamingServices.forEach((service) => {
			if (settings.value[service]?.skipCredits !== undefined) {
				settings.value[service].skipCredits = value
			}
		})
		if (value) {
			streamingServices.forEach((service) => {
				// @ts-expect-error ?. handles the error
				if (settings.value[service]?.watchCredits !== undefined) {
					// @ts-expect-error ?. handles the error
					settings.value[service].watchCredits = false
				}
			})
		}
	},
})

const watchCredits = computed({
	// @ts-expect-error ?. handles the error
	get: () => streamingServices.every((service) => settings.value[service]?.watchCredits ?? true),
	set: (value) => {
		streamingServices.forEach((service) => {
			// @ts-expect-error ?. handles the error
			if (settings.value[service]?.watchCredits !== undefined) {
				// @ts-expect-error ?. handles the error
				settings.value[service].watchCredits = value
			}
		})
		if (value) {
			streamingServices.forEach((service) => {
				if (settings.value[service]?.skipCredits !== undefined) {
					settings.value[service].skipCredits = false
				}
			})
		}
	},
})
const blockAds = computed({
	get: () =>
		settings.value?.Amazon.skipAd &&
		settings.value?.Netflix.skipAd &&
		settings.value?.Disney.skipAd &&
		settings.value?.Paramount.skipAd,
	set: (value) => {
		settings.value.Amazon.skipAd =
			settings.value.Netflix.skipAd =
			settings.value.Disney.skipAd =
			settings.value.Paramount.skipAd =
				value
	},
})

const speedSlider = computed({
	get: () => streamingServices.every((service) => settings.value[service].speedSlider),
	set: (value) => {
		streamingServices.forEach((service) => {
			settings.value[service].speedSlider = value
		})
	},
})

const showRating = computed({
	get: () => streamingServices.every((service) => settings.value[service]?.showRating ?? true),
	set: (value) => {
		streamingServices.forEach((service) => {
			if (settings.value[service]?.showRating !== undefined) {
				settings.value[service].showRating = value
			}
		})
	},
})

const hideTitles = computed({
	get: () =>
		settings.value?.Amazon.hideTitles && settings.value?.Netflix.hideTitles && settings.value?.Disney.hideTitles,
	set: (value) => {
		settings.value.Amazon.hideTitles = settings.value.Netflix.hideTitles = settings.value.Disney.hideTitles = value
	},
})
</script>
<style scoped></style>

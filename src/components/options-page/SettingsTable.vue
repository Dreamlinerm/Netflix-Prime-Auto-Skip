<template>
	<table class="featureTable">
		<thead>
			<tr>
				<th>{{ $t("feature") }}</th>
				<th>{{ $t("shared") }}</th>
				<th class="other">Netflix</th>
				<th class="other">Prime</th>
				<th class="other">Disney+</th>
				<th class="other">Crunchyroll</th>
				<th class="other">HBO</th>
				<th class="other">Paramount+</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<td>
					<SettingLabel
						:title="$t('skipIntroSwitch')"
						:help="$t('skipIntroDescription')"
					/>
				</td>
				<td>
					<Switch v-model="skipIntro"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Netflix.skipIntro"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Amazon.skipIntro"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Disney.skipIntro"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Crunchyroll.skipIntro"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.HBO.skipIntro"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Paramount.skipIntro"></Switch>
				</td>
			</tr>
			<tr>
				<td>
					<SettingLabel
						:title="$t('skipCreditsSwitch')"
						:help="$t('skipCreditsDescription')"
					/>
				</td>
				<td>
					<Switch v-model="skipCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="NetflixSkipCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="AmazonSkipCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="DisneySkipCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Crunchyroll.skipCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="HBOSkipCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Paramount.skipCredits"></Switch>
				</td>
			</tr>
			<tr>
				<td>
					<SettingLabel
						:title="$t('watchCreditsSwitch')"
						:help="$t('watchCreditsDescription')"
					/>
				</td>
				<td>
					<Switch v-model="watchCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="NetflixWatchCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="AmazonWatchCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="DisneyWatchCredits"></Switch>
				</td>
				<td class="other"><span class="text-base-content/30">–</span></td>
				<td class="other">
					<Switch v-model="HBOWatchCredits"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Paramount.watchCredits"></Switch>
				</td>
			</tr>
			<tr>
				<td>
					<SettingLabel
						:title="$t('skipAdSwitch')"
						:help="$t('skipAdDescription')"
					/>
				</td>
				<td>
					<Switch v-model="skipAd"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Netflix.skipAd"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Amazon.skipAd"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Disney.skipAd"></Switch>
				</td>
				<td class="other"><span class="text-base-content/30">–</span></td>
				<td class="other"><span class="text-base-content/30">–</span></td>
				<td class="other">
					<Switch v-model="settings.Paramount.skipAd"></Switch>
				</td>
			</tr>
			<tr>
				<td>
					<SettingLabel
						:title="$t('showRatingSwitch')"
						:help="$t('showRatingDescription')"
					/>
				</td>
				<td>
					<Switch v-model="showRating"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Netflix.showRating"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Amazon.showRating"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Disney.showRating"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Crunchyroll.showRating"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.HBO.showRating"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Paramount.showRating"></Switch>
				</td>
			</tr>
			<tr>
				<td>
					<SettingLabel
						:title="$t('speedSliderSwitch')"
						:help="$t('speedSliderDescription')"
					/>
				</td>
				<td>
					<Switch v-model="speedSlider"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Netflix.speedSlider"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Amazon.speedSlider"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Disney.speedSlider"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Crunchyroll.speedSlider"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.HBO.speedSlider"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Paramount.speedSlider"></Switch>
				</td>
			</tr>
			<tr>
				<td>
					<SettingLabel
						:title="$t('hideTitlesSwitch')"
						:help="$t('hideTitlesDescription')"
					/>
				</td>
				<td>
					<Switch v-model="hideTitles"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Netflix.hideTitles"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Amazon.hideTitles"></Switch>
				</td>
				<td class="other">
					<Switch v-model="settings.Disney.hideTitles"></Switch>
				</td>
				<td class="other"><span class="text-base-content/30">–</span></td>
				<td class="other"><span class="text-base-content/30">–</span></td>
				<td class="other"><span class="text-base-content/30">–</span></td>
			</tr>
		</tbody>
	</table>
</template>

<script setup lang="ts">
import SettingLabel from "@/components/SettingLabel.vue"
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

const AmazonSkipCredits = computed({
	get: () => settings.value.Amazon.skipCredits,
	set: (value) => {
		settings.value.Amazon.skipCredits = value
		if (value) settings.value.Amazon.watchCredits = false
	},
})
const NetflixSkipCredits = computed({
	get: () => settings.value.Netflix.skipCredits,
	set: (value) => {
		settings.value.Netflix.skipCredits = value
		if (value) settings.value.Netflix.watchCredits = false
	},
})
const DisneySkipCredits = computed({
	get: () => settings.value.Disney.skipCredits,
	set: (value) => {
		settings.value.Disney.skipCredits = value
		if (value) settings.value.Disney.watchCredits = false
	},
})
const HBOSkipCredits = computed({
	get: () => settings.value.HBO.skipCredits,
	set: (value) => {
		settings.value.HBO.skipCredits = value
		if (value) settings.value.HBO.watchCredits = false
	},
})

const AmazonWatchCredits = computed({
	get: () => settings.value.Amazon.watchCredits,
	set: (value) => {
		settings.value.Amazon.watchCredits = value
		if (value) settings.value.Amazon.skipCredits = false
	},
})
const NetflixWatchCredits = computed({
	get: () => settings.value.Netflix.watchCredits,
	set: (value) => {
		settings.value.Netflix.watchCredits = value
		if (value) settings.value.Netflix.skipCredits = false
	},
})
const DisneyWatchCredits = computed({
	get: () => settings.value.Disney.watchCredits,
	set: (value) => {
		settings.value.Disney.watchCredits = value
		if (value) settings.value.Disney.skipCredits = false
	},
})
const HBOWatchCredits = computed({
	get: () => settings.value.HBO.watchCredits,
	set: (value) => {
		settings.value.HBO.watchCredits = value
		if (value) settings.value.HBO.skipCredits = false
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
const skipAd = computed({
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
	// @ts-expect-error ?. handles the error
	get: () => streamingServices.every((service) => settings.value[service]?.showRating ?? true),
	set: (value) => {
		streamingServices.forEach((service) => {
			// @ts-expect-error ?. handles the error
			if (settings.value[service]?.showRating !== undefined) {
				// @ts-expect-error ?. handles the error
				settings.value[service].showRating = value
			}
		})
	},
})
const hideTitles = computed({
	get: () =>
		settings.value?.Netflix.hideTitles && settings.value?.Amazon.hideTitles && settings.value?.Disney.hideTitles,
	set: (value) => {
		settings.value.Netflix.hideTitles = settings.value.Amazon.hideTitles = settings.value.Disney.hideTitles = value
	},
})
</script>

<style scoped>
@reference "@/assets/base.css";
table {
	@apply w-full table-fixed rounded-2xl border border-base-content/10 bg-base-200/70;
	border-collapse: separate;
	border-spacing: 0;
}
.featureTable tr *:nth-of-type(2) {
	@apply border-r border-base-content/10;
}
.featureTable tr td label {
	@apply mx-auto align-middle;
}
.featureTable th {
	@apply px-2 py-3 text-xs font-semibold leading-tight text-base-content/70;
}
.featureTable th:first-child {
	@apply w-[25%] text-left;
}
.featureTable td {
	@apply border-t border-base-content/10 px-2 py-2.5;
}
.featureTable th:not(:first-child),
.featureTable td:not(:first-child) {
	text-align: center;
}
.featureTable th:first-child,
.featureTable td:first-child {
	@apply pl-5 text-left;
}
.featureTable tbody tr:last-child td {
	@apply border-b-0;
}
p {
	@apply m-0;
}

@media only screen and (max-width: 800px), only screen and (max-height: 600px) {
	.featureTable th:first-child {
		@apply w-[45%];
	}
	.other {
		display: none;
	}
}
</style>

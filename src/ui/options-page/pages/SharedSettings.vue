<script setup lang="ts">
import SettingLabel from "@/components/SettingLabel.vue"
import { streamingServices } from "@/constants/streamingServices"

const optionsStore = useOptionsStore()
const { settings } = storeToRefs(optionsStore)

const speedSlider = computed({
	get: () => streamingServices.every((service) => settings.value[service]?.speedSlider ?? true),
	set: (value) => {
		streamingServices.forEach((service) => {
			if (settings.value[service]?.speedSlider !== undefined) {
				settings.value[service].speedSlider = value
			}
		})
	},
})
const SliderPreview = ref(10)
const isMobile = /mobile|streamingEnhanced/i.test(navigator.userAgent)
</script>
<template>
	<main class="shared-settings">
		<header class="page-header">
			<h1>{{ $t("sharedPageTitle") }}</h1>
			<p>{{ $t("sharedPageDescription") }}</p>
		</header>

		<div
			v-if="isMobile"
			class="settings-card"
		>
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('userAgentSwitch')" /></h2>
					<p>{{ $t("userAgentDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.userAgent"></Switch>
			</div>
		</div>

		<section class="feature-card">
			<OptionsPageSettingsTable />
		</section>

		<OptionalPermission />

		<section class="settings-card">
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('dimLowRatingsSwitch')" /></h2>
					<p>{{ $t("dimLowRatingsDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.dimLowRatings"></Switch>
			</div>

			<div class="rating-settings">
				<h2><SettingLabel :title="$t('editRatings')" /></h2>
				<div class="rating-grid">
					<div
						v-for="(threshold, index) in settings.General.RatingThresholds"
						:key="index"
						class="rating-row"
					>
						<div class="rating-color dropdown">
							<button
								type="button"
								class="color-swatch block"
								:style="{ backgroundColor: threshold.color }"
								:aria-label="$t('pickColor')"
							></button>
							<div
								tabindex="0"
								class="dropdown-content menu bg-base-100 rounded-box z-10 w-52 p-2 shadow-sm"
							>
								<ColorPicker v-model="threshold.color" />
							</div>
						</div>
						<label class="rating-value">
							<span>≤</span>
							<input
								v-model="threshold.value"
								type="number"
								class="input"
								:disabled="threshold.value === 10"
								:aria-label="$t('pickRating')"
							/>
						</label>
						<button
							class="btn btn-ghost btn-sm"
							@click="settings.General.RatingThresholds[index] = defaultSettings.General.RatingThresholds[index]"
						>
							{{ $t("reset") }}
						</button>
					</div>
				</div>
			</div>
		</section>

		<section class="settings-card setting-list">
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('playOnFullScreenSwitch')" /></h2>
					<p>{{ $t("playOnFullScreenDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.playOnFullScreen"></Switch>
			</div>
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('doubleClickSwitch')" /></h2>
					<p>{{ $t("doubleClickDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.doubleClick"></Switch>
			</div>
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('scrollVolumeSwitch')" /></h2>
					<p>{{ $t("scrollVolumeDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.scrollVolume"></Switch>
			</div>
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('showYearSwitch')" /></h2>
					<p>{{ $t("showYearDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.showYear"></Switch>
			</div>
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('epilepsySwitch')" /></h2>
					<p>{{ $t("epilepsyDescription") }}</p>
				</div>
				<Switch v-model="settings.Video.epilepsy"></Switch>
			</div>
		</section>

		<section class="settings-card">
			<div class="setting-row">
				<div class="setting-copy">
					<h2><SettingLabel :title="$t('speedSliderSwitch')" /></h2>
					<p>{{ $t("speedSliderDescription") }}</p>
				</div>
				<Switch v-model="speedSlider"></Switch>
			</div>

			<div class="slider-settings">
				<h2><SettingLabel :title="$t('sliderOptions')" /></h2>
				<label>
					<span>{{ $t("sliderStepSize") }}</span>
					<input
						v-model="settings.General.sliderSteps"
						type="number"
						class="input"
					/>
				</label>
				<label>
					<span>{{ $t("sliderMin") }}</span>
					<input
						v-model="settings.General.sliderMin"
						type="number"
						class="input"
					/>
				</label>
				<label>
					<span>{{ $t("sliderMax") }}</span>
					<input
						v-model="settings.General.sliderMax"
						type="number"
						class="input"
					/>
				</label>
				<div class="preview-control">
					<label for="slider-preview">{{ $t("sliderPreview") }}</label>
					<div class="preview-range">
						<input
							id="slider-preview"
							v-model="SliderPreview"
							type="range"
							:min="settings.General.sliderMin"
							:max="settings.General.sliderMax"
							:step="settings.General.sliderSteps"
						/>
						<output>{{ SliderPreview / 10 }}x</output>
					</div>
				</div>
			</div>
		</section>
	</main>
</template>

<style scoped>
@reference "@/assets/base.css";

.shared-settings {
	@apply flex flex-col gap-5 pb-10;
}

.page-header {
	@apply mb-1;
}

.page-header p {
	@apply mt-2 max-w-3xl text-sm leading-relaxed text-base-content/70;
}

.settings-card {
	@apply rounded-2xl border border-base-content/10 bg-base-200/70 px-5 py-1 shadow-sm;
}

.setting-row {
	@apply flex items-center justify-between gap-6 py-4;
}

.setting-copy {
	@apply min-w-0;
}

.setting-copy h2,
.rating-settings h2,
.slider-settings h2 {
	@apply text-sm font-medium leading-snug;
}

.setting-copy p {
	@apply mt-1 text-sm leading-relaxed text-base-content/65;
}

.setting-list .setting-row + .setting-row {
	@apply border-t border-base-content/10;
}

.rating-settings {
	@apply pb-4 border-t border-base-content/10 pt-4;
}

.rating-grid {
	@apply mt-3 grid grid-cols-1 gap-2;
}

.rating-row {
	@apply flex items-center gap-3 rounded-xl border border-base-content/10 bg-base-100/70 p-3;
}

.color-swatch {
	@apply h-8 w-8 cursor-pointer rounded-lg border border-base-content/20 shadow-sm;
}

.rating-value {
	@apply flex flex-1 items-center gap-2;
}

.rating-value .input {
	@apply h-9 w-28;
}

.slider-settings {
	@apply pb-4 grid gap-3 border-t border-base-content/10 pt-4 sm:grid-cols-2;
}

.slider-settings h2 {
	@apply sm:col-span-2;
}

.slider-settings > label {
	@apply flex items-center justify-between gap-3 rounded-xl bg-base-100/70 px-3 py-2 text-sm;
}

.slider-settings > label .input {
	@apply h-9 w-28;
}

.preview-control {
	@apply rounded-xl bg-base-100/70 px-3 py-2 text-sm sm:col-span-2;
}

.preview-range {
	@apply mt-2 flex items-center gap-4;
}

.preview-range input {
	@apply w-full accent-secondary;
}

.preview-range output {
	@apply min-w-12 text-right font-semibold tabular-nums;
}

@media (max-width: 640px) {
	.settings-card {
		@apply rounded-xl px-4;
	}

	.setting-row {
		@apply gap-4;
	}
}
</style>

<template>
	<main>
		<div
			class="flex items-center"
			:class="advancedSettings ? 'mb-5' : ''"
		>
			<RouterLinkUp v-if="!advancedSettings" />
			<h1 class="text-amazon">
				{{ $t("pageSpecificTitle", ["Prime Video"]) }}
			</h1>
		</div>
		<div :class="advancedSettings ? 'advanced-settings-grid' : ''">
			<template
				v-for="setting in settingsList"
				:key="setting"
			>
				<article :class="advancedSettings ? 'advanced-setting-card' : ''">
					<div :class="advancedSettings ? 'advanced-setting-row' : 'py-1 m-0 flex'">
						<div :class="advancedSettings ? '' : 'tooltip flex'">
							<p :class="advancedSettings ? 'advanced-setting-title' : ''">
								{{ $t(setting + "Switch") }}
							</p>
							<template v-if="!advancedSettings">
								<i-mdi-help-circle height="1rem" />
								<div
									class="tooltip-content text-primary-content"
									style="transform: unset; inset: auto auto var(--tt-off) 0%"
								>
									{{ $t(setting + "Description") }}
								</div>
							</template>
						</div>
						<Switch
							v-model="settings.Amazon[setting]"
							:class="advancedSettings ? '' : 'ml-auto'"
						></Switch>
					</div>
					<p
						v-if="advancedSettings"
						class="advanced-setting-description"
					>
						{{ $t(setting + "Description") }}
					</p>
				</article>
			</template>
		</div>
	</main>
</template>
<script setup lang="ts">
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

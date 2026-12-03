<template>
	<main>
		<div
			class="flex items-center"
			:class="advancedSettings ? 'mb-5' : ''"
		>
			<RouterLinkUp v-if="!advancedSettings" />
			<h1 class="text-crunchyroll">
				{{ $t("pageSpecificTitle", ["Crunchyroll"]) }}
			</h1>
		</div>
		<div :class="advancedSettings ? 'advanced-settings-grid' : ''">
			<template
				v-for="setting in settingsList"
				:key="setting"
			>
				<article :class="advancedSettings ? 'advanced-setting-card' : ''">
					<div :class="advancedSettings ? 'advanced-setting-row' : 'p-1 m-0 flex'">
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
							v-model="settings.Crunchyroll[setting]"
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
			<article :class="advancedSettings ? 'advanced-setting-card' : ''">
				<div :class="advancedSettings ? 'advanced-setting-row' : 'py-1 m-0 flex'">
					<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("user") + " " }}</p>
					<img
						:class="advancedSettings ? 'h-10 w-10 rounded-lg object-cover' : ''"
						alt="profile"
						:src="
							settings.General.Crunchyroll_profilePicture
								? settings.General.Crunchyroll_profilePicture
								: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='
						"
						style="margin-left: auto; height: 40px; border-radius: 4px; margin-right: 8px"
					/>
				</div>
			</article>
			<article :class="advancedSettings ? 'advanced-setting-card' : ''">
				<div :class="advancedSettings ? 'advanced-setting-row' : 'p-1 m-0 flex'">
					<div :class="advancedSettings ? '' : 'tooltip flex'">
						<p :class="advancedSettings ? 'advanced-setting-title whitespace-nowrap' : 'whitespace-nowrap mr-2'">
							{{ $t("crunchyrollDelay") }}
						</p>
						<template v-if="!advancedSettings">
							<i-mdi-help-circle height="1rem" />
							<div
								class="tooltip-content text-primary-content"
								style="transform: unset; inset: auto auto var(--tt-off) 0%"
							>
								{{ $t("crunchyrollDelayDescription") }}
							</div>
						</template>
					</div>
					<input
						v-model="settings.General.Crunchyroll_skipTimeout"
						type="number"
						:class="advancedSettings ? 'input border-inherit w-32' : 'w-full p-1 m-0 input border-inherit'"
						min="0"
						@change="setTimeout(($event.target as HTMLInputElement).value)"
					/>
				</div>
				<p
					v-if="advancedSettings"
					class="advanced-setting-description"
				>
					{{ $t("crunchyrollDelayDescription") }}
				</p>
			</article>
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
const settingsList: Array<
	"skipIntro" | "skipCredits" | "skipAfterCredits" | "releaseCalendar" | "profile" | "bigPlayer"
> = ["skipAfterCredits", "releaseCalendar", "bigPlayer", "profile"]
function setTimeout(num: string | null) {
	const parsed = Number.parseInt(num || "0")
	if (parsed > 0) settings.value.General.Crunchyroll_skipTimeout = parsed
	else settings.value.General.Crunchyroll_skipTimeout = 0
}
</script>

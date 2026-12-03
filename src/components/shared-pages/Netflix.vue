<template>
	<main>
		<div
			class="flex items-center"
			:class="advancedSettings ? 'mb-5' : ''"
		>
			<RouterLinkUp v-if="!advancedSettings" />
			<h1 class="text-netflix">
				{{ $t("pageSpecificTitle", ["Netflix"]) }}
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
							v-model="settings.Netflix[setting]"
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
					<div class="flex min-w-0 items-center gap-2">
						<p :class="advancedSettings ? 'advanced-setting-title' : ''">{{ $t("user") + " " }}</p>
						<p
							:class="advancedSettings ? 'text-sm' : ''"
							style="text-transform: capitalize"
						>
							{{ settings.General.profileName }}
						</p>
					</div>
					<img
						:class="advancedSettings ? 'h-10 w-10 rounded-lg object-cover' : ''"
						alt="profile"
						:src="
							settings.General.profilePicture
								? settings.General.profilePicture
								: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='
						"
						style="margin-left: auto; height: 40px; border-radius: 4px; margin-right: 8px"
					/>
				</div>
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
const settingsList: Array<"skipRecap" | "skipBlocked" | "profile" | "removeGames"> = [
	"skipRecap",
	"skipBlocked",
	"profile",
	"removeGames",
]
</script>

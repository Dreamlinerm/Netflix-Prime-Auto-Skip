<script setup lang="ts">
function openHiddenTitles() {
	browser.tabs.create({ url: browser.runtime.getURL("src/ui/options-page/index.html#/options-page/HiddenTitles") })
}
</script>

<template>
	<div class="grid grid-cols-3 gap-2">
		<RouterLink
			to="/action-popup/SharedOptions"
			class="popupMenuButton"
			draggable="false"
		>
			<i-mdi-transit-connection-variant class="icon" />
			<span class="tile-label">{{ $t("sharedSettings") }}</span>
		</RouterLink>
		<RouterLink
			to="/action-popup/Amazon"
			class="popupMenuButton"
			style="--tile: var(--color-amazon)"
			draggable="false"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				class="icon"
			>
				<path
					fill="currentColor"
					d="M13.2,11H10V7H13.2A2,2 0 0,1 15.2,9A2,2 0 0,1 13.2,11M13,3H6V21H10V15H13A6,6 0 0,0 19,9C19,5.68 16.31,3 13,3Z"
				/>
			</svg>
			<span class="tile-label">Prime Video</span>
		</RouterLink>
		<RouterLink
			to="/action-popup/Netflix"
			class="popupMenuButton"
			style="--tile: var(--color-netflix)"
			draggable="false"
		>
			<i-mdi-netflix class="icon" />
			<span class="tile-label">Netflix</span>
		</RouterLink>
		<RouterLink
			to="/action-popup/Crunchyroll"
			class="popupMenuButton"
			style="--tile: var(--color-crunchyroll)"
			draggable="false"
		>
			<svg
				viewBox="1.8 1.581 247.263 220"
				xmlns="http://www.w3.org/2000/svg"
				class="icon"
			>
				<g>
					<path
						fill="currentColor"
						d="m115.377 209.8c-3.54-.33-12.852-1.943-16.306-2.825-29.863-7.625-55.154-28.074-68.537-55.418-7.337-14.99-10.395-28.396-10.383-45.52.012-17.144 3.117-30.818 10.335-45.52 5.406-11.01 11.625-19.636 20.453-28.37 16.513-16.336 37.43-26.45 61.124-29.552 7.746-1.014 24.143-.684 31.377.631 15.045 2.737 28.553 8.112 40.658 16.178 25.149 16.76 41.461 42.39 45.714 71.828.91 6.303 1.437 19.42.824 20.515-.335.598-.508-.028-.727-2.62-1.086-12.843-6.642-28.373-14.307-39.991-23.298-35.313-66.767-50.295-107.013-36.883-31.064 10.352-54.41 36.615-60.818 68.416-3.169 15.725-2.218 31.139 2.86 46.355 8.953 26.836 30.382 48.274 57.558 57.584 6.41 2.196 14.64 4.026 20.068 4.461 6.5.522 4.861 1.018-3.157.956-4.376-.033-8.75-.135-9.723-.225z"
					/>
					<path
						fill="currentColor"
						d="m137.695 196.826c-33.594-2.447-61.427-27.495-67.236-60.507-1.057-6.008-1.261-17.24-.413-22.769 5.036-32.827 30.288-57.733 63.23-62.362 6.676-.938 18.574-.61 24.969.69 5.562 1.13 11.728 3.138 16.572 5.394l3.757 1.75-3.536 1.669c-12.758 6.025-20.633 20.118-18.784 33.619 1.851 13.52 11.2 24.13 24.622 27.945 4.832 1.374 12.22 1.373 17.054 0 6.25-1.777 11.152-4.682 15.613-9.254 1.506-1.544 2.835-2.648 2.954-2.455.119.194.463 2.322.765 4.73.745 5.939.308 17.238-.886 22.88-3.803 17.967-13.386 33.049-28.08 44.192-13.907 10.546-32.305 15.81-50.601 14.478z"
					/>
				</g>
			</svg>
			<span class="tile-label">Crunchyroll</span>
		</RouterLink>
		<RouterLink
			to="/action-popup/Statistics"
			class="popupMenuButton"
			draggable="false"
		>
			<i-mdi-chart-bar class="icon" />
			<span class="tile-label">{{ $t("statisticPageTitle") }}</span>
		</RouterLink>
		<button
			type="button"
			class="popupMenuButton"
			@click="openHiddenTitles"
		>
			<i-mdi-eye-off-outline class="icon" />
			<span class="tile-label">{{ $t("hiddenTitlesNav") }}</span>
		</button>
	</div>
	<div class="grid grid-cols-3 gap-2 pt-2">
		<a
			class="btn rounded-xl"
			href="https://streaming.krebber.dev"
			target="_blank"
		>
			<span class="flex items-center justify-center gap-2 whitespace-nowrap">
				<i-mdi-web class="icon h-5 w-5 shrink-0" />
				Website
			</span>
		</a>
		<a
			class="btn btn-secondary rounded-xl"
			href="https://streaming.krebber.dev/donate"
			target="_blank"
		>
			<span class="flex items-center justify-center gap-2 whitespace-nowrap">
				<i-mdi-gift class="icon h-5 w-5 shrink-0" />
				{{ $t("donate") }}
			</span>
		</a>
		<a
			class="btn rounded-xl"
			href="https://discord.gg/5fBYathA7d"
			target="_blank"
		>
			<span class="flex items-center justify-center gap-2 whitespace-nowrap">
				<i-mdi-discord class="icon h-5 w-5 shrink-0" />
				Discord
			</span>
		</a>
	</div>
</template>

<style scoped>
@reference "@/assets/base.css";

.popupMenuButton {
	@apply flex min-h-28 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-base-content/10 bg-base-200/70 p-3 text-base-content no-underline transition-colors select-none;
}
.popupMenuButton:hover {
	@apply border-base-content/25 bg-base-content/10;
}
.popupMenuButton .icon {
	@apply h-10 w-10;
	color: var(--tile, currentColor);
}
.tile-label {
	@apply text-center text-sm leading-tight font-medium;
}
</style>

export default function BottomBar() {
	// Build the element without React/JSX to avoid missing typings/runtime.
	const el = document.createElement('div');
	el.className = 'bottombar';
	el.textContent = 'Njoro canning@2025';
	return el;
}

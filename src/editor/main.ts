import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { useSettingsStore } from './stores/settings'
import { injectThemeStyles } from './lib/inject-theme-styles'
import './styles/global.css'
import './styles/preview-default.css'

injectThemeStyles()

const app = createApp(App)
app.use(createPinia())
app.mount('#app')

// Load persisted settings (theme + AI config) and keep them synced.
const settings = useSettingsStore()
settings.load().then(() => settings.startAutoSave())

export default defineNuxtPlugin(() => {
  const { plausibleScriptUrl, plausibleDomain } = useRuntimeConfig().public
  const src = plausibleScriptUrl.trim()
  if (!URL.canParse(src) || !['https:', 'http:'].includes(new URL(src).protocol)) return

  const domain = plausibleDomain.trim()
  if (domain) {
    useHead({ script: [{ key: 'plausible', src, defer: true, 'data-domain': domain }] })
    return
  }

  useHead({
    script: [
      {
        key: 'plausible-init',
        innerHTML: `window.plausible = window.plausible || function () {
  (window.plausible.q = window.plausible.q || []).push(arguments)
}
window.plausible.init = window.plausible.init || function (options) {
  window.plausible.o = options || {}
}
window.plausible.init()`
      },
      { key: 'plausible', src, defer: true }
    ]
  })
})

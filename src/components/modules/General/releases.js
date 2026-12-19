const semver = require('semver')
const repo = 'bisdat/WebTools-NG'
const api = 'https://api.github.com/repos/' + repo + '/releases'

function selectUpdate(releases, installed, beta, skip) {
    if (!Array.isArray(releases) || !semver.valid(installed)) return null
    let best = null
    for (const release of releases) {
        if (!release || release.draft || !release.published_at) continue
        const tag = release.tag_name
        if (typeof tag !== 'string') continue
        const version = semver.valid(tag.replace(/^V/, 'v'))
        if (!version || !semver.gt(version, installed)) continue
        if (!beta && (release.prerelease || semver.prerelease(version))) continue
        if (best && !semver.gt(version, best.version)) continue
        const url = 'https://github.com/' + repo + '/releases/tag/' + encodeURIComponent(tag)
        if (release.html_url !== url) continue
        best = {version, url, name: release.name || tag, date: release.published_at.slice(0, 10)}
    }
    return best && best.version !== skip ? best : null
}

module.exports = {api, repo, selectUpdate}

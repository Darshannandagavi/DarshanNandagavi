import assert from 'node:assert/strict'
import test from 'node:test'
import GitHubCache from '../models/GitHubCache.js'
import { getGitHubSnapshot } from '../services/githubService.js'

test('GitHub service aggregates public API data and serves stale cache on failure', async () => {
  const originalEnvironment = {
    GITHUB_USERNAME: process.env.GITHUB_USERNAME,
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  }
  const originalFetch = globalThis.fetch
  const originalFindOne = GitHubCache.findOne
  const originalFindOneAndUpdate = GitHubCache.findOneAndUpdate
  let cached = null
  let requestCount = 0
  const profile = {
    login: 'test-user',
    name: 'Test User',
    avatar_url: 'https://avatars.example/test.png',
    html_url: 'https://github.com/test-user',
    public_repos: 1,
    followers: 2,
    following: 3,
  }
  const repository = {
    id: 5,
    name: 'portfolio',
    full_name: 'test-user/portfolio',
    description: 'Portfolio application',
    language: 'JavaScript',
    stargazers_count: 7,
    forks_count: 4,
    open_issues_count: 1,
    updated_at: '2026-01-03T00:00:00Z',
    pushed_at: '2026-01-02T00:00:00Z',
    created_at: '2025-01-01T00:00:00Z',
    size: 12,
    html_url: 'https://github.com/test-user/portfolio',
    topics: ['portfolio'],
  }

  process.env.GITHUB_USERNAME = 'test-user'
  delete process.env.GITHUB_TOKEN
  GitHubCache.findOne = () => ({ lean: async () => cached })
  GitHubCache.findOneAndUpdate = async (_filter, update) => {
    cached = {
      data: update.$set.data,
      lastSyncedAt: update.$set.lastSyncedAt,
      expiresAt: update.$set.expiresAt,
    }
    return cached
  }
  globalThis.fetch = async (url) => {
    requestCount += 1
    const path = String(url)
    const data = path.includes('/events/public')
      ? [{
          type: 'PushEvent',
          created_at: '2026-01-04T00:00:00Z',
          repo: { name: 'test-user/portfolio' },
          payload: { commits: [{ sha: 'abc123', message: 'Add dashboard' }] },
        }]
      : path.includes('/repos?')
        ? [repository]
        : profile
    return { ok: true, json: async () => data }
  }

  try {
    const live = await getGitHubSnapshot()
    assert.equal(live.username, 'test-user')
    assert.equal(live.totals.stars, 7)
    assert.equal(live.totals.forks, 4)
    assert.equal(live.repositories[0].name, 'portfolio')
    assert.equal(live.recentCommits[0].message, 'Add dashboard')
    assert.equal(live.contributions, null)
    assert.match(live.contributionLimitation, /require a personal access token/)
    assert.equal(live.stale, false)

    const requestCountAfterSync = requestCount
    const warmCache = await getGitHubSnapshot()
    assert.equal(warmCache.stale, false)
    assert.equal(requestCount, requestCountAfterSync)

    cached.expiresAt = new Date(Date.now() - 1000)
    globalThis.fetch = async () => { throw new Error('network unavailable') }
    const stale = await getGitHubSnapshot({ forceRefresh: true })
    assert.equal(stale.stale, true)
    assert.equal(stale.username, 'test-user')
    assert.match(stale.warning, /network unavailable/)
  } finally {
    globalThis.fetch = originalFetch
    GitHubCache.findOne = originalFindOne
    GitHubCache.findOneAndUpdate = originalFindOneAndUpdate
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

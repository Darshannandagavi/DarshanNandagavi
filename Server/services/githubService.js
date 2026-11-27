import GitHubCache from '../models/GitHubCache.js'

const cacheKey = 'public-profile'
const apiBase = 'https://api.github.com'

async function githubRequest(path, token, signal) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'portfolio-dashboard',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
  })

  if (!response.ok) {
    const error = new Error(`GitHub API request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return response.json()
}

async function fetchRepositories(username, token, signal) {
  const repositories = []
  for (let page = 1; page <= 10; page += 1) {
    const batch = await githubRequest(
      `/users/${encodeURIComponent(username)}/repos?type=owner&visibility=public&sort=updated&per_page=100&page=${page}`,
      token,
      signal,
    )
    repositories.push(...batch)
    if (batch.length < 100) break
  }
  return repositories
}

async function fetchContributionCalendar(username, token, signal) {
  if (!token) return null
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date contributionCount }
          }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          repository { nameWithOwner isPrivate }
          contributions { totalCount }
        }
      }
    }
  }`
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'portfolio-dashboard',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
    signal,
  })
  if (!response.ok) throw new Error(`GitHub GraphQL request failed (${response.status})`)
  const result = await response.json()
  if (result.errors?.length) throw new Error('GitHub contribution data is unavailable')
  return result.data?.user?.contributionsCollection || null
}

function sumByLanguage(repositories) {
  const totals = {}
  for (const repository of repositories) {
    if (repository.language) totals[repository.language] = (totals[repository.language] || 0) + 1
  }
  return Object.entries(totals)
    .map(([language, repositoriesCount]) => ({ language, repositories: repositoriesCount }))
    .sort((left, right) => right.repositories - left.repositories)
}

function publicCommits(events) {
  return events
    .filter((event) => event.type === 'PushEvent')
    .flatMap((event) =>
      (event.payload?.commits || []).map((commit) => ({
        sha: commit.sha,
        message: commit.message || '',
        date: event.created_at,
        repository: event.repo?.name || '',
        url: `https://github.com/${event.repo?.name}/commit/${commit.sha}`,
      })),
    )
    .slice(0, 30)
}

async function fetchGitHubData() {
  const username = process.env.GITHUB_USERNAME || 'Darshannandagavi'
  const token = process.env.GITHUB_TOKEN || ''
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const [profile, repositories, events] = await Promise.all([
      githubRequest(`/users/${encodeURIComponent(username)}`, token, controller.signal),
      fetchRepositories(username, token, controller.signal),
      githubRequest(`/users/${encodeURIComponent(username)}/events/public?per_page=100`, token, controller.signal),
    ])
    let contributionData = null
    let contributionError = ''
    try {
      contributionData = await fetchContributionCalendar(
        username,
        token,
        controller.signal,
      )
    } catch (error) {
      contributionError = error.message
    }

    return {
      username: profile.login,
      profile: {
        name: profile.name,
        avatarUrl: profile.avatar_url,
        bio: profile.bio,
        location: profile.location,
        company: profile.company,
        blog: profile.blog,
        profileUrl: profile.html_url,
        publicRepositories: profile.public_repos,
        followers: profile.followers,
        following: profile.following,
      },
      repositories: repositories.map((repository) => ({
        id: repository.id,
        name: repository.name,
        fullName: repository.full_name,
        description: repository.description,
        language: repository.language,
        stars: repository.stargazers_count,
        forks: repository.forks_count,
        openIssues: repository.open_issues_count,
        updatedAt: repository.updated_at,
        pushedAt: repository.pushed_at,
        createdAt: repository.created_at,
        size: repository.size,
        visibility: repository.visibility || 'public',
        url: repository.html_url,
        topics: repository.topics || [],
        isFork: repository.fork,
      })),
      totals: {
        publicRepositories: profile.public_repos,
        stars: repositories.reduce((sum, repository) => sum + repository.stargazers_count, 0),
        forks: repositories.reduce((sum, repository) => sum + repository.forks_count, 0),
      },
      languageDistribution: sumByLanguage(repositories),
      recentCommits: publicCommits(events),
      recentActivity: events.slice(0, 30).map((event) => ({
        type: event.type,
        repository: event.repo?.name || '',
        date: event.created_at,
        action: event.payload?.action || '',
        ref: event.payload?.ref || '',
        commits: event.payload?.commits?.length || 0,
        url: event.repo?.name ? `https://github.com/${event.repo.name}` : '',
      })),
      contributions: contributionData?.contributionCalendar
        ? {
            total: contributionData.contributionCalendar.totalContributions,
            weeks: contributionData.contributionCalendar.weeks,
            monthly: Object.entries(
              contributionData.contributionCalendar.weeks
                .flatMap((week) => week.contributionDays)
                .reduce((months, day) => {
                  const month = day.date.slice(0, 7)
                  months[month] = (months[month] || 0) + day.contributionCount
                  return months
                }, {}),
            )
              .map(([month, count]) => ({ month, count }))
              .sort((left, right) => left.month.localeCompare(right.month)),
            repositories: (contributionData.commitContributionsByRepository || [])
              .filter((item) => item.repository && !item.repository.isPrivate)
              .map((item) => ({
                repository: item.repository?.nameWithOwner || '',
                contributions: item.contributions?.totalCount || 0,
              }))
              .sort((left, right) => right.contributions - left.contributions),
          }
        : null,
      contributionLimitation: contributionData?.contributionCalendar
        ? ''
        : token
          ? contributionError || 'GitHub did not return contribution data.'
          : 'GitHub contribution calendars require a personal access token. Public REST data does not expose a contribution heatmap.',
      fetchedRepositoryCount: repositories.length,
      repositoryListTruncated: repositories.length < profile.public_repos,
    }
  } finally {
    clearTimeout(timeout)
  }
}

export async function getGitHubSnapshot({ forceRefresh = false } = {}) {
  const cached = await GitHubCache.findOne({ key: cacheKey }).lean()
  const now = new Date()
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return { ...cached.data, lastSyncedAt: cached.lastSyncedAt, stale: false }
  }

  try {
    const data = await fetchGitHubData()
    const cacheMinutes = Math.max(1, Number(process.env.GITHUB_CACHE_MINUTES) || 15)
    const lastSyncedAt = new Date()
    const expiresAt = new Date(lastSyncedAt.getTime() + cacheMinutes * 60_000)
    await GitHubCache.findOneAndUpdate(
      { key: cacheKey },
      { $set: { data, lastSyncedAt, expiresAt } },
      { upsert: true, new: true, runValidators: true },
    )
    return { ...data, lastSyncedAt, stale: false }
  } catch (error) {
    if (cached) {
      return {
        ...cached.data,
        lastSyncedAt: cached.lastSyncedAt,
        stale: true,
        warning: error.message,
      }
    }
    throw error
  }
}

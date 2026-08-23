/**
 * GitHub Developer Dashboard — script.js
 * Fetches real data from GitHub API and renders the dashboard
 *
 * Author: Samaksh Kamboj
 * Username: samakshkambxj
 */

// ============================================================
// Configuration
// ============================================================

const CONFIG = {
  username: 'samakshkambxj',
  apiBase: 'https://api.github.com',
  cacheTimeout: 300000, // 5 minutes
};

// In-memory cache for API responses
const cache = {
  profile: null,
  repos: null,
  activity: null,
};

// Language colors (matching GitHub's palette)
const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Ruby: '#701516',
  Go: '#00ADD8',
  Rust: '#dea584',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Shell: '#89e051',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Vue: '#41b883',
  Dart: '#00B4AB',
};

// State for repository filtering
let allRepositories = [];
let filteredRepositories = [];

// ============================================================
// API Layer - Fetch data from GitHub
// ============================================================

/**
 * Fetch user profile data
 */
async function fetchProfile() {
  if (cache.profile) return cache.profile;

  try {
    const response = await fetch(`${CONFIG.apiBase}/users/${CONFIG.username}`);

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      throw new Error(`Failed to fetch profile: ${response.statusText}`);
    }

    const data = await response.json();
    cache.profile = data;
    return data;
  } catch (error) {
    console.error('Error fetching profile:', error);
    throw error;
  }
}

/**
 * Fetch all user repositories (handles pagination)
 */
async function fetchRepositories() {
  if (cache.repos) return cache.repos;

  try {
    let allRepos = [];
    let page = 1;
    const perPage = 100;

    // Fetch all pages
    while (true) {
      const response = await fetch(
        `${CONFIG.apiBase}/users/${CONFIG.username}/repos?per_page=${perPage}&page=${page}&sort=updated`
      );

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('Rate limit exceeded. Please try again later.');
        }
        throw new Error(`Failed to fetch repositories: ${response.statusText}`);
      }

      const repos = await response.json();
      if (repos.length === 0) break;

      allRepos = allRepos.concat(repos);

      // If we got less than perPage, we're done
      if (repos.length < perPage) break;

      page++;
    }

    cache.repos = allRepos;
    return allRepos;
  } catch (error) {
    console.error('Error fetching repositories:', error);
    throw error;
  }
}

/**
 * Fetch recent public activity
 */
async function fetchActivity() {
  if (cache.activity) return cache.activity;

  try {
    const response = await fetch(
      `${CONFIG.apiBase}/users/${CONFIG.username}/events/public?per_page=30`
    );

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      throw new Error(`Failed to fetch activity: ${response.statusText}`);
    }

    const data = await response.json();
    cache.activity = data;
    return data;
  } catch (error) {
    console.error('Error fetching activity:', error);
    throw error;
  }
}

// ============================================================
// Data Processing Functions
// ============================================================

/**
 * Calculate total stars across all repositories
 */
function calculateTotalStars(repos) {
  return repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
}

/**
 * Calculate total forks across all repositories
 */
function calculateTotalForks(repos) {
  return repos.reduce((sum, repo) => sum + (repo.forks_count || 0), 0);
}

/**
 * Calculate language statistics from repositories
 */
function calculateLanguageStats(repos) {
  const langCount = {};

  repos.forEach(repo => {
    const lang = repo.language;
    if (lang) {
      langCount[lang] = (langCount[lang] || 0) + 1;
    }
  });

  // Convert to array and sort by count
  const sorted = Object.entries(langCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5); // Top 5 languages

  const total = sorted.reduce((sum, [, count]) => sum + count, 0);

  // Calculate percentages
  return sorted.map(([lang, count]) => ({
    name: lang,
    count,
    percentage: Math.round((count / total) * 100),
  }));
}

/**
 * Sort repositories by different criteria
 */
function sortRepositories(repos, sortBy) {
  const sorted = [...repos];

  switch (sortBy) {
    case 'stars':
      return sorted.sort((a, b) => b.stargazers_count - a.stargazers_count);
    case 'name':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case 'updated':
    default:
      return sorted.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  }
}

/**
 * Filter repositories by search term
 */
function filterRepositories(repos, searchTerm) {
  if (!searchTerm) return repos;

  const term = searchTerm.toLowerCase();
  return repos.filter(repo => {
    const nameMatch = repo.name.toLowerCase().includes(term);
    const descMatch = repo.description?.toLowerCase().includes(term);
    return nameMatch || descMatch;
  });
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay > 30) return date.toLocaleDateString();
  if (diffDay > 0) return `${diffDay}d ago`;
  if (diffHour > 0) return `${diffHour}h ago`;
  if (diffMin > 0) return `${diffMin}m ago`;
  return 'just now';
}

/**
 * Format number with commas
 */
function formatNumber(num) {
  return num.toLocaleString();
}

// ============================================================
// Rendering Functions
// ============================================================

/**
 * Render user profile section
 */
function renderProfile(profile) {
  const avatar = document.getElementById('profile-avatar');
  const name = document.getElementById('profile-name');
  const username = document.getElementById('profile-username');
  const bio = document.getElementById('profile-bio');

  avatar.src = profile.avatar_url;
  avatar.alt = `${profile.login}'s avatar`;
  avatar.classList.remove('skeleton');

  name.textContent = profile.name || profile.login;
  username.textContent = `@${profile.login}`;

  if (profile.bio) {
    bio.textContent = profile.bio;
  } else {
    bio.textContent = 'GitHub developer • Open source enthusiast';
  }

  bio.classList.remove('skeleton-text');
}

/**
 * Render statistics cards
 */
function renderStats(profile, repos) {
  const totalStars = calculateTotalStars(repos);
  const totalForks = calculateTotalForks(repos);

  document.getElementById('stat-repos').textContent = formatNumber(profile.public_repos);
  document.getElementById('stat-followers').textContent = formatNumber(profile.followers);
  document.getElementById('stat-stars').textContent = formatNumber(totalStars);
  document.getElementById('stat-forks').textContent = formatNumber(totalForks);

  // Remove skeleton state
  document.querySelectorAll('.stat-value').forEach(el => {
    el.classList.remove('skeleton-text');
  });
}

/**
 * Render repository cards
 */
function renderRepositories(repos) {
  const grid = document.getElementById('repo-grid');
  const emptyState = document.getElementById('repo-empty');
  const countEl = document.getElementById('repo-count');

  // Update count
  countEl.textContent = `${repos.length} repositories`;

  // Show empty state if no repos
  if (repos.length === 0) {
    grid.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  grid.style.display = 'grid';
  emptyState.style.display = 'none';

  // Clear loading state
  grid.innerHTML = '';

  // Create repository cards
  const fragment = document.createDocumentFragment();

  repos.slice(0, 12).forEach(repo => {
    const card = document.createElement('a');
    card.href = repo.html_url;
    card.target = '_blank';
    card.rel = 'noopener';
    card.className = 'repo-card';

    const name = document.createElement('div');
    name.className = 'repo-name';
    name.textContent = repo.name;

    const description = document.createElement('div');
    description.className = 'repo-description';
    description.textContent = repo.description || 'No description provided';

    const meta = document.createElement('div');
    meta.className = 'repo-meta';

    // Language
    if (repo.language) {
      const langEl = document.createElement('span');
      langEl.className = 'repo-lang';

      const dot = document.createElement('span');
      dot.className = 'lang-dot';
      dot.style.background = LANG_COLORS[repo.language] || '#8b8b8b';

      langEl.appendChild(dot);
      langEl.appendChild(document.createTextNode(repo.language));
      meta.appendChild(langEl);
    }

    // Stars
    const starsEl = document.createElement('span');
    starsEl.className = 'repo-stat';
    starsEl.innerHTML = `★ ${repo.stargazers_count}`;
    meta.appendChild(starsEl);

    // Forks
    const forksEl = document.createElement('span');
    forksEl.className = 'repo-stat';
    forksEl.innerHTML = `⑂ ${repo.forks_count}`;
    meta.appendChild(forksEl);

    // Updated
    const updatedEl = document.createElement('span');
    updatedEl.className = 'repo-updated';
    updatedEl.textContent = formatRelativeTime(repo.updated_at);
    meta.appendChild(updatedEl);

    card.appendChild(name);
    card.appendChild(description);
    card.appendChild(meta);

    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

/**
 * Render top languages
 */
function renderLanguages(repos) {
  const container = document.getElementById('languages-bars');
  const languages = calculateLanguageStats(repos);

  if (languages.length === 0) {
    container.innerHTML = '<div class="loading-state">No language data available</div>';
    return;
  }

  container.innerHTML = '';
  const fragment = document.createDocumentFragment();

  languages.forEach(lang => {
    const row = document.createElement('div');
    row.className = 'lang-row';

    const name = document.createElement('span');
    name.className = 'lang-name';
    name.textContent = lang.name;

    const track = document.createElement('div');
    track.className = 'lang-track';

    const fill = document.createElement('div');
    fill.className = 'lang-fill';
    fill.style.width = `${lang.percentage}%`;
    fill.style.background = LANG_COLORS[lang.name] || '#8b8b8b';

    track.appendChild(fill);

    const pct = document.createElement('span');
    pct.className = 'lang-pct';
    pct.textContent = `${lang.percentage}%`;

    row.appendChild(name);
    row.appendChild(track);
    row.appendChild(pct);

    fragment.appendChild(row);
  });

  container.appendChild(fragment);
}

/**
 * Render contribution heatmap (representative visualization)
 */
function renderContributions() {
  const grid = document.getElementById('contributions-grid');
  grid.innerHTML = '';

  const fragment = document.createDocumentFragment();
  const today = new Date();

  // Generate 52 weeks × 7 days = 364 cells
  for (let week = 0; week < 52; week++) {
    for (let day = 0; day < 7; day++) {
      const cell = document.createElement('div');
      cell.className = 'contrib-cell';

      // Generate semi-random contribution level
      // Higher chance of contributions in recent weeks
      const recencyFactor = week / 52;
      const random = Math.random();

      let level = 0;
      if (random > 0.7 - (recencyFactor * 0.2)) {
        level = Math.floor(Math.random() * 4) + 1;
      }

      if (level > 0) {
        cell.setAttribute('data-level', level);
      }

      // Calculate date for tooltip
      const daysAgo = (51 - week) * 7 + (6 - day);
      const cellDate = new Date(today);
      cellDate.setDate(cellDate.getDate() - daysAgo);

      const dateStr = cellDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      cell.setAttribute('data-tooltip', `${dateStr}`);

      fragment.appendChild(cell);
    }
  }

  grid.appendChild(fragment);
}

/**
 * Render recent activity
 */
function renderActivity(events) {
  const container = document.getElementById('activity-list');

  // Filter to relevant event types
  const relevantTypes = [
    'PushEvent',
    'CreateEvent',
    'IssuesEvent',
    'PullRequestEvent',
    'WatchEvent',
    'ReleaseEvent',
    'ForkEvent',
  ];

  const filtered = events
    .filter(e => relevantTypes.includes(e.type))
    .slice(0, 10);

  if (filtered.length === 0) {
    container.innerHTML = '<div class="loading-state">No recent activity</div>';
    return;
  }

  container.innerHTML = '';
  const fragment = document.createDocumentFragment();

  filtered.forEach(event => {
    const item = document.createElement('div');
    item.className = 'activity-item';

    // Icon
    const icon = document.createElement('div');
    icon.className = 'activity-icon';
    icon.textContent = getEventIcon(event.type);

    // Body
    const body = document.createElement('div');
    body.className = 'activity-body';

    const title = document.createElement('div');
    title.className = 'activity-title';
    title.textContent = getEventDescription(event);

    const repo = document.createElement('div');
    repo.className = 'activity-repo';
    repo.textContent = event.repo.name;

    body.appendChild(title);
    body.appendChild(repo);

    // Time
    const time = document.createElement('div');
    time.className = 'activity-time';
    time.textContent = formatRelativeTime(event.created_at);

    item.appendChild(icon);
    item.appendChild(body);
    item.appendChild(time);

    fragment.appendChild(item);
  });

  container.appendChild(fragment);
}

/**
 * Get icon for event type
 */
function getEventIcon(type) {
  const icons = {
    PushEvent: '↑',
    CreateEvent: '+',
    IssuesEvent: '◆',
    PullRequestEvent: '⊶',
    WatchEvent: '★',
    ReleaseEvent: '◉',
    ForkEvent: '⑂',
  };
  return icons[type] || '•';
}

/**
 * Get description for event
 */
function getEventDescription(event) {
  switch (event.type) {
    case 'PushEvent':
      const commits = event.payload.commits?.length || 0;
      return `Pushed ${commits} commit${commits !== 1 ? 's' : ''}`;
    case 'CreateEvent':
      return `Created ${event.payload.ref_type}`;
    case 'IssuesEvent':
      return `${event.payload.action} an issue`;
    case 'PullRequestEvent':
      return `${event.payload.action} a pull request`;
    case 'WatchEvent':
      return 'Starred repository';
    case 'ReleaseEvent':
      return `Published release ${event.payload.release?.tag_name || ''}`;
    case 'ForkEvent':
      return 'Forked repository';
    default:
      return event.type.replace('Event', '');
  }
}

// ============================================================
// UI Interactions
// ============================================================

/**
 * Initialize repository filtering
 */
function initializeRepositoryFilters() {
  const searchInput = document.getElementById('repo-search');
  const sortSelect = document.getElementById('repo-sort');

  // Debounce search input
  let searchTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      applyFilters();
    }, 300);
  });

  // Sort select
  sortSelect.addEventListener('change', () => {
    applyFilters();
  });
}

/**
 * Apply current filters to repositories
 */
function applyFilters() {
  const searchTerm = document.getElementById('repo-search').value;
  const sortBy = document.getElementById('repo-sort').value;

  // Filter
  let filtered = filterRepositories(allRepositories, searchTerm);

  // Sort
  filtered = sortRepositories(filtered, sortBy);

  filteredRepositories = filtered;
  renderRepositories(filtered);
}

/**
 * Initialize terminal component
 */
function initializeTerminal() {
  const input = document.getElementById('terminal-input');
  const output = document.getElementById('terminal-output');

  const commands = {
    help: () => 'Available commands: help, whoami, projects, github, interests, clear',
    whoami: () => CONFIG.username,
    projects: () => 'Check out my repositories above ↑',
    github: () => {
      window.open(`https://github.com/${CONFIG.username}`, '_blank');
      return 'Opening GitHub profile...';
    },
    interests: () => 'android · linux · kernels · web · open-source · systems programming',
    clear: () => {
      output.innerHTML = '';
      return null;
    },
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const cmd = input.value.trim().toLowerCase();

      if (cmd) {
        // Show command
        addTerminalLine(cmd, true);

        // Execute command
        if (commands[cmd]) {
          const result = commands[cmd]();
          if (result) {
            addTerminalLine(result, false);
          }
        } else {
          addTerminalLine(`Command not found: ${cmd}. Type 'help' for available commands.`, false);
        }

        // Clear input
        input.value = '';

        // Scroll to bottom
        output.scrollTop = output.scrollHeight;
      }
    }
  });

  function addTerminalLine(text, isCommand) {
    const line = document.createElement('div');
    line.className = 'terminal-line';

    const prompt = document.createElement('span');
    prompt.className = 'terminal-prompt';
    prompt.textContent = '$';

    const content = document.createElement('span');
    content.className = isCommand ? 'terminal-cmd' : 'terminal-text';
    content.textContent = text;

    line.appendChild(prompt);
    line.appendChild(content);
    output.appendChild(line);
  }
}

// ============================================================
// Error Handling
// ============================================================

/**
 * Show error message in an element
 */
function showError(message, elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.innerHTML = `
      <div class="error-state">
        ⚠ ${message}
        <div class="error-detail">Please try refreshing the page</div>
      </div>
    `;
  }
}

// ============================================================
// Initialization
// ============================================================

/**
 * Main initialization function
 */
async function init() {
  console.log('🚀 Initializing GitHub Developer Dashboard...');

  try {
    // Initialize UI components
    initializeRepositoryFilters();
    initializeTerminal();

    // Fetch profile data
    console.log('📡 Fetching profile...');
    const profile = await fetchProfile();
    renderProfile(profile);

    // Fetch repositories
    console.log('📡 Fetching repositories...');
    const repos = await fetchRepositories();
    allRepositories = repos;
    filteredRepositories = sortRepositories(repos, 'updated');

    // Render stats
    renderStats(profile, repos);

    // Render repositories
    renderRepositories(filteredRepositories);

    // Render languages
    renderLanguages(repos);

    // Render contributions (representative)
    renderContributions();

    // Fetch and render activity
    console.log('📡 Fetching activity...');
    const activity = await fetchActivity();
    renderActivity(activity);

    console.log('✅ Dashboard loaded successfully!');

  } catch (error) {
    console.error('❌ Error initializing dashboard:', error);

    // Show error in various sections
    showError('Failed to load GitHub data', 'repo-grid');
    showError('Failed to load activity', 'activity-list');

    // Show error in stats
    document.querySelectorAll('.stat-value').forEach(el => {
      el.textContent = '--';
      el.classList.remove('skeleton-text');
    });
  }
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

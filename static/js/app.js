// State Management
const state = {
    allUpdates: [],
    filteredUpdates: [],
    selectedUpdate: null,
    activeCategory: 'All',
    searchQuery: '',
    sortOrder: 'newest',
    theme: localStorage.getItem('theme') || 'dark',
    charts: {
        trends: null,
        categories: null
    }
};

// DOM Elements
const elements = {
    html: document.documentElement,
    timelineContainer: document.getElementById('timeline-container'),
    skeletonLoader: document.getElementById('skeleton-loader'),
    noResults: document.getElementById('no-results'),
    
    // Stats elements
    totalUpdatesCount: document.getElementById('total-updates-count'),
    featuresCount: document.getElementById('features-count'),
    fixesCount: document.getElementById('fixes-count'),
    othersCount: document.getElementById('others-count'),
    
    // Header controls
    feedMainTitle: document.getElementById('feed-main-title'),
    statusPulse: document.getElementById('status-pulse'),
    statusText: document.getElementById('status-text'),
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    
    // Toolbar controls
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    categoryPills: document.getElementById('category-pills'),
    sortSelect: document.getElementById('sort-select'),
    
    // Analytics
    toggleAnalyticsBtn: document.getElementById('toggle-analytics-btn'),
    analyticsBody: document.getElementById('analytics-body'),
    trendsCanvas: document.getElementById('releasesChart'),
    categoriesCanvas: document.getElementById('categoriesChart'),
    
    // Composer
    tweetComposer: document.getElementById('tweet-sidebar'),
    composerHint: document.getElementById('composer-hint'),
    selectedPreviewBox: document.getElementById('selected-preview-box'),
    previewDate: document.getElementById('preview-date'),
    previewBadge: document.getElementById('preview-badge'),
    tweetTextarea: document.getElementById('tweet-content-textarea'),
    charCount: document.getElementById('char-count'),
    tweetSubmitBtn: document.getElementById('tweet-submit-btn'),
    clearTweetBtn: document.getElementById('clear-tweet-btn'),
    
    // Theme
    themeToggleBtn: document.getElementById('theme-toggle-btn')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchReleases();
});

// Theme Management
function initTheme() {
    elements.html.setAttribute('data-theme', state.theme);
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    elements.html.setAttribute('data-theme', state.theme);
    localStorage.setItem('theme', state.theme);
    
    // Redraw charts with theme-appropriate colors
    updateChartsTheme();
}

// Event Listeners Setup
function setupEventListeners() {
    // Refresh feed
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search input
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim();
        toggleClearSearchButton();
        applyFiltersAndSort();
    });
    
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        toggleClearSearchButton();
        applyFiltersAndSort();
        elements.searchInput.focus();
    });
    
    // Category pills
    elements.categoryPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        
        // Update active class
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');
        
        state.activeCategory = pill.dataset.category;
        applyFiltersAndSort();
    });
    
    // Sort ordering
    elements.sortSelect.addEventListener('change', (e) => {
        state.sortOrder = e.target.value;
        applyFiltersAndSort();
    });
    
    // Toggle Analytics panel collapse
    elements.toggleAnalyticsBtn.addEventListener('click', () => {
        const isCollapsed = elements.analyticsBody.classList.toggle('collapsed');
        if (isCollapsed) {
            elements.toggleAnalyticsBtn.innerHTML = '<i data-lucide="chevron-down"></i> Expand';
        } else {
            elements.toggleAnalyticsBtn.innerHTML = '<i data-lucide="chevron-up"></i> Collapse';
        }
        lucide.createIcons();
    });
    
    // Tweet composer keyboard events
    elements.tweetTextarea.addEventListener('input', () => {
        updateTweetComposerUI();
    });
    
    // Clear tweet selection
    elements.clearTweetBtn.addEventListener('click', () => {
        clearComposerSelection();
    });
    
    // Theme toggle button
    elements.themeToggleBtn.addEventListener('click', toggleTheme);
}

// Check search input state to show/hide clear icon
function toggleClearSearchButton() {
    if (state.searchQuery.length > 0) {
        elements.clearSearchBtn.classList.remove('hidden');
    } else {
        elements.clearSearchBtn.classList.add('hidden');
    }
}

// Fetch Release Notes from API
async function fetchReleases(forceRefresh = false) {
    setLoadingState(true);
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success && result.data) {
            const data = result.data;
            state.allUpdates = data.updates || [];
            
            // Set header feed details
            elements.feedMainTitle.innerText = data.title || 'BigQuery Release Notes';
            
            const cacheText = result.status.includes('cached') ? ' (Cached)' : ' (Live)';
            elements.statusText.innerText = `Connected${cacheText}`;
            elements.statusPulse.className = 'status-pulse'; // Reset class
            
            // Populate overview stats
            updateOverviewStats();
            
            // Build analytics charts
            buildTrendsChart();
            buildCategoriesChart();
            
            // Apply filtering and sorting to render cards
            applyFiltersAndSort();
        } else {
            showErrorState(result.message || 'An error occurred while fetching release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showErrorState('Failed to connect to the backend server. Please verify your connection.');
    } finally {
        setLoadingState(false);
    }
}

// Set UI elements to loading or active
function setLoadingState(isLoading) {
    if (isLoading) {
        elements.refreshBtn.classList.add('spinning');
        elements.statusPulse.className = 'status-pulse loading';
        elements.statusText.innerText = 'Syncing release notes...';
        elements.skeletonLoader.classList.remove('hidden');
        elements.timelineContainer.classList.add('hidden');
        elements.noResults.classList.add('hidden');
    } else {
        elements.refreshBtn.classList.remove('spinning');
        elements.skeletonLoader.classList.add('hidden');
    }
}

// Handle fetch failure states
function showErrorState(message) {
    elements.statusText.innerText = 'Sync error';
    elements.statusPulse.className = 'status-pulse error';
    elements.timelineContainer.classList.add('hidden');
    elements.noResults.classList.remove('hidden');
    elements.noResults.querySelector('h3').innerText = 'Synchronization Failed';
    elements.noResults.querySelector('p').innerText = message;
}

// Compute statistics counts
function updateOverviewStats() {
    const total = state.allUpdates.length;
    let features = 0;
    let fixes = 0;
    let others = 0;
    
    state.allUpdates.forEach(update => {
        const category = update.category.toLowerCase();
        if (category.includes('feature')) features++;
        else if (category.includes('fix')) fixes++;
        else others++;
    });
    
    elements.totalUpdatesCount.innerText = total;
    elements.featuresCount.innerText = features;
    elements.fixesCount.innerText = fixes;
    elements.othersCount.innerText = others;
}

// Filter and Sort implementation
function applyFiltersAndSort() {
    // 1. Filtering
    state.filteredUpdates = state.allUpdates.filter(update => {
        // Category Filter
        const matchesCategory = state.activeCategory === 'All' || 
            update.category.toLowerCase() === state.activeCategory.toLowerCase();
            
        // Search Query Filter
        let matchesSearch = true;
        if (state.searchQuery.length > 0) {
            const query = state.searchQuery.toLowerCase();
            const textToSearch = `${update.category} ${update.date} ${update.content}`.toLowerCase();
            matchesSearch = textToSearch.includes(query);
        }
        
        return matchesCategory && matchesSearch;
    });
    
    // 2. Sorting
    state.filteredUpdates.sort((a, b) => {
        const dateA = new Date(a.iso_date || a.date);
        const dateB = new Date(b.iso_date || b.date);
        
        return state.sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    // 3. Render Cards
    renderTimelineCards();
}

// HTML Highlighting helper for search matching
function highlightSearchText(text, query) {
    if (!query) return text;
    
    // Strip regex special characters to prevent breaking
    const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // Match queries but avoid matching inside HTML tag attributes (e.g. tag links, class names)
    // A simple regex approach that highlights terms outside of HTML tags:
    const regex = new RegExp(`(${escapedQuery})(?=[^>]*<(?:/|$))`, 'gi');
    return text.replace(regex, '<span class="highlight">$1</span>');
}

// Render release cards in the DOM
function renderTimelineCards() {
    elements.timelineContainer.innerHTML = '';
    
    if (state.filteredUpdates.length === 0) {
        elements.timelineContainer.classList.add('hidden');
        elements.noResults.classList.remove('hidden');
        return;
    }
    
    elements.noResults.classList.add('hidden');
    elements.timelineContainer.classList.remove('hidden');
    
    const fragment = document.createDocumentFragment();
    
    state.filteredUpdates.forEach(update => {
        const card = document.createElement('article');
        const isSelected = state.selectedUpdate && state.selectedUpdate.id === update.id;
        
        card.className = `release-card cat-${update.category.toLowerCase()} ${isSelected ? 'selected' : ''}`;
        card.dataset.id = update.id;
        
        // Determine category badge class
        const badgeClass = `card-badge badge-${update.category.toLowerCase()}`;
        
        // Highlight matching queries in date, category, and html content
        const displayedCategory = highlightSearchText(update.category, state.searchQuery);
        const displayedDate = highlightSearchText(update.date, state.searchQuery);
        const displayedContent = highlightSearchText(update.content, state.searchQuery);
        
        card.innerHTML = `
            <div class="card-header">
                <div class="header-meta">
                    <span class="${badgeClass}">${displayedCategory}</span>
                    <span class="card-date">${displayedDate}</span>
                </div>
                <div class="card-actions">
                    <button class="action-btn tweet-action" title="Prepare Tweet for X" onclick="event.stopPropagation(); handleTweetClick('${update.id}')">
                        <i data-lucide="twitter"></i>
                    </button>
                    <a class="action-btn link-action" href="${update.link}" target="_blank" title="View Source Docs" onclick="event.stopPropagation()">
                        <i data-lucide="external-link"></i>
                    </a>
                </div>
            </div>
            <div class="card-content">
                ${displayedContent}
            </div>
        `;
        
        // Click card to select for tweeting
        card.addEventListener('click', () => {
            selectCard(update);
        });
        
        fragment.appendChild(card);
    });
    
    elements.timelineContainer.appendChild(fragment);
    lucide.createIcons();
}

// Select a release card to populate Tweet Composer
function selectCard(update) {
    state.selectedUpdate = update;
    
    // Highlight selected card visually
    document.querySelectorAll('.release-card').forEach(card => {
        if (card.dataset.id === update.id) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });
    
    // Fill text composer
    elements.composerHint.classList.add('hidden');
    elements.selectedPreviewBox.classList.remove('hidden');
    elements.previewDate.innerText = update.date;
    elements.previewBadge.innerText = update.category;
    elements.previewBadge.className = `preview-badge badge-${update.category.toLowerCase()}`;
    
    elements.tweetTextarea.value = update.tweet_text;
    updateTweetComposerUI();
    
    // Scroll composer into view on mobile screens
    if (window.innerWidth <= 950) {
        elements.tweetComposer.scrollIntoView({ behavior: 'smooth' });
    }
}

// Click callback for the card-level Tweet action button
window.handleTweetClick = function(id) {
    const update = state.allUpdates.find(u => u.id === id);
    if (update) {
        selectCard(update);
        elements.tweetTextarea.focus();
    }
};

// Reset Tweet Composer selection
function clearComposerSelection() {
    state.selectedUpdate = null;
    document.querySelectorAll('.release-card').forEach(card => card.classList.remove('selected'));
    
    elements.composerHint.classList.remove('hidden');
    elements.selectedPreviewBox.classList.add('hidden');
    elements.tweetTextarea.value = '';
    updateTweetComposerUI();
}

// Update character counts and Tweet submission button state
function updateTweetComposerUI() {
    const text = elements.tweetTextarea.value;
    const len = text.length;
    
    elements.charCount.innerText = `${len} / 280`;
    
    // Standard Twitter limits are 280 chars
    if (len > 0 && len <= 280) {
        elements.tweetSubmitBtn.classList.remove('disabled');
        elements.tweetSubmitBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        
        if (len > 260) {
            elements.charCount.style.color = '#ef4444'; // Red warning close to limit
        } else if (len > 240) {
            elements.charCount.style.color = '#fbbf24'; // Amber warning
        } else {
            elements.charCount.style.color = 'var(--text-muted)';
        }
    } else {
        elements.tweetSubmitBtn.classList.add('disabled');
        elements.tweetSubmitBtn.removeAttribute('href');
        elements.charCount.style.color = len > 280 ? '#ef4444' : 'var(--text-muted)';
    }
}

// Theme configuration colors for charts
function getChartThemeColors() {
    const isDark = state.theme === 'dark';
    return {
        text: isDark ? '#cbd5e1' : '#475569',
        grid: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
        chartBackground: isDark ? '#161f36' : '#ffffff'
    };
}

// Rebuild trends chart (releases per month)
function buildTrendsChart() {
    const colors = getChartThemeColors();
    
    // Aggregate data by month (YYYY-MM)
    const monthlyCounts = {};
    state.allUpdates.forEach(update => {
        // Extract YYYY-MM
        const iso = update.iso_date;
        if (!iso) return;
        const monthKey = iso.substring(0, 7); // "2026-06"
        monthlyCounts[monthKey] = (monthlyCounts[monthKey] || 0) + 1;
    });
    
    // Sort months chronologically
    const sortedMonths = Object.keys(monthlyCounts).sort();
    const dataPoints = sortedMonths.map(m => monthlyCounts[m]);
    
    // Convert month key to user friendly display (e.g. "Jun 2026")
    const labels = sortedMonths.map(m => {
        const [year, month] = m.split('-');
        const date = new Date(year, parseInt(month) - 1, 1);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    });
    
    if (state.charts.trends) {
        state.charts.trends.destroy();
    }
    
    // If no data, render empty state
    if (labels.length === 0) return;
    
    state.charts.trends = new Chart(elements.trendsCanvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Updates Per Month',
                data: dataPoints,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointBackgroundColor: '#3b82f6',
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    displayColors: false,
                    padding: 10,
                    titleFont: { family: 'Outfit', size: 13 },
                    bodyFont: { family: 'Inter', size: 12 }
                }
            },
            scales: {
                x: {
                    grid: { color: colors.grid },
                    ticks: { color: colors.text, font: { family: 'Inter', size: 10 } }
                },
                y: {
                    grid: { color: colors.grid },
                    ticks: { 
                        color: colors.text, 
                        font: { family: 'Inter', size: 10 },
                        stepSize: 1,
                        precision: 0 
                    }
                }
            }
        }
    });
}

// Rebuild category breakdown donut chart
function buildCategoriesChart() {
    const colors = getChartThemeColors();
    
    // Aggregate category counts
    const categoryCounts = {};
    state.allUpdates.forEach(update => {
        const cat = update.category;
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });
    
    const labels = Object.keys(categoryCounts);
    const dataPoints = labels.map(c => categoryCounts[c]);
    
    // Match colors to variables
    const backgroundColors = labels.map(c => {
        const name = c.toLowerCase();
        if (name.includes('feature')) return '#10b981'; // green
        if (name.includes('fix')) return '#f59e0b'; // orange
        if (name.includes('deprecation')) return '#ef4444'; // red
        if (name.includes('changed')) return '#8b5cf6'; // purple
        return '#64748b'; // slate
    });
    
    if (state.charts.categories) {
        state.charts.categories.destroy();
    }
    
    if (labels.length === 0) return;
    
    state.charts.categories = new Chart(elements.categoriesCanvas, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataPoints,
                backgroundColor: backgroundColors,
                borderWidth: state.theme === 'dark' ? 2 : 1,
                borderColor: colors.chartBackground
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: colors.text,
                        font: { family: 'Inter', size: 10 },
                        boxWidth: 12,
                        padding: 10
                    }
                },
                tooltip: {
                    padding: 10,
                    titleFont: { family: 'Outfit', size: 13 },
                    bodyFont: { family: 'Inter', size: 12 }
                }
            },
            cutout: '65%'
        }
    });
}

// Redraw chart styles dynamically when switching Light/Dark theme
function updateChartsTheme() {
    const colors = getChartThemeColors();
    
    // Update trends chart config
    if (state.charts.trends) {
        const chart = state.charts.trends;
        chart.options.scales.x.grid.color = colors.grid;
        chart.options.scales.x.ticks.color = colors.text;
        chart.options.scales.y.grid.color = colors.grid;
        chart.options.scales.y.ticks.color = colors.text;
        chart.update();
    }
    
    // Update categories chart config
    if (state.charts.categories) {
        const chart = state.charts.categories;
        chart.options.plugins.legend.labels.color = colors.text;
        chart.data.datasets[0].borderColor = colors.chartBackground;
        chart.update();
    }
}

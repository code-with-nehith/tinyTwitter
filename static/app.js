// API Base URL
const API_URL = '/api/tweets';

// DOM Elements
const tweetForm = document.getElementById('tweetForm');
const authorInput = document.getElementById('author');
const contentInput = document.getElementById('content');
const charCount = document.getElementById('charCount');
const tweetsList = document.getElementById('tweetsList');
const tweetIdInput = document.getElementById('tweetId');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');

// Character counter
contentInput.addEventListener('input', () => {
    const length = contentInput.value.length;
    charCount.textContent = length;
    charCount.style.color = length > 250 ? '#e0245e' : '#8899a6';
});

// Load tweets on page load
document.addEventListener('DOMContentLoaded', () => {
    loadTweets();
});

// Load all tweets
async function loadTweets() {
    try {
        tweetsList.innerHTML = '<div class="loading">Loading tweets...</div>';
        const response = await fetch(API_URL);
        const tweets = await response.json();
        
        if (tweets.length === 0) {
            tweetsList.innerHTML = '<div class="no-tweets">No tweets yet. Be the first to tweet!</div>';
            return;
        }
        
        tweetsList.innerHTML = tweets.map(tweet => createTweetHTML(tweet)).join('');
    } catch (error) {
        console.error('Error loading tweets:', error);
        tweetsList.innerHTML = '<div class="no-tweets">Error loading tweets. Please try again.</div>';
    }
}

// Create HTML for a single tweet
function createTweetHTML(tweet) {
    const date = new Date(tweet.created_at);
    const formattedDate = date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    return `
        <div class="tweet" data-id="${tweet.id}">
            <div class="tweet-header">
                <span class="tweet-author">@${escapeHtml(tweet.author)}</span>
                <span class="tweet-date">${formattedDate}</span>
            </div>
            <div class="tweet-content">${escapeHtml(tweet.content)}</div>
            <div class="tweet-actions">
                <button class="edit-btn" onclick="editTweet(${tweet.id})">✏️ Edit</button>
                <button class="delete-btn" onclick="deleteTweet(${tweet.id})">🗑️ Delete</button>
            </div>
        </div>
    `;
}

// Handle form submission (Create or Update)
tweetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const author = authorInput.value.trim();
    const content = contentInput.value.trim();
    const tweetId = tweetIdInput.value;
    
    if (!author || !content) {
        alert('Please fill in all fields');
        return;
    }
    
    try {
        const tweetData = { author, content };
        let response;
        
        if (tweetId) {
            // Update existing tweet
            response = await fetch(`${API_URL}/${tweetId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(tweetData)
            });
        } else {
            // Create new tweet
            response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(tweetData)
            });
        }
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Reset form and reload tweets
        resetForm();
        loadTweets();
    } catch (error) {
        console.error('Error saving tweet:', error);
        alert('Error saving tweet. Please try again.');
    }
});

// Edit tweet
async function editTweet(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        const tweet = await response.json();
        
        // Populate form
        tweetIdInput.value = tweet.id;
        authorInput.value = tweet.author;
        contentInput.value = tweet.content;
        charCount.textContent = tweet.content.length;
        
        // Update button text and show cancel button
        submitBtn.textContent = 'Update Tweet';
        cancelBtn.style.display = 'inline-block';
        
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        console.error('Error loading tweet:', error);
        alert('Error loading tweet. Please try again.');
    }
}

// Delete tweet
async function deleteTweet(id) {
    if (!confirm('Are you sure you want to delete this tweet?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        loadTweets();
    } catch (error) {
        console.error('Error deleting tweet:', error);
        alert('Error deleting tweet. Please try again.');
    }
}

// Cancel editing
cancelBtn.addEventListener('click', resetForm);

// Reset form
function resetForm() {
    tweetForm.reset();
    tweetIdInput.value = '';
    submitBtn.textContent = 'Tweet';
    cancelBtn.style.display = 'none';
    charCount.textContent = '0';
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

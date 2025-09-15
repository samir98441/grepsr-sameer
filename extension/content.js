// Content script for Grepsr Data Extractor
// This script runs in the context of web pages to help with HTML capture

// Listen for messages from popup or background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getHTML') {
        try {
            // Wait for DOM to be fully loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => {
                    sendResponse({ html: document.documentElement.outerHTML });
                });
                return true; // Keep message channel open for async response
            } else {
                sendResponse({ html: document.documentElement.outerHTML });
            }
        } catch (error) {
            sendResponse({ error: error.message });
        }
    }
    
    return false;
});

// Optional: Add visual feedback when extension is active
function addExtractionIndicator() {
    const indicator = document.createElement('div');
    indicator.id = 'grepsr-indicator';
    indicator.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #3b82f6;
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: 12px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        z-index: 10000;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        opacity: 0;
        transform: translateY(-10px);
        transition: all 0.3s ease;
    `;
    indicator.textContent = 'Extracting data...';
    document.body.appendChild(indicator);
    
    // Animate in
    setTimeout(() => {
        indicator.style.opacity = '1';
        indicator.style.transform = 'translateY(0)';
    }, 10);
    
    // Remove after 2 seconds
    setTimeout(() => {
        indicator.style.opacity = '0';
        indicator.style.transform = 'translateY(-10px)';
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.parentNode.removeChild(indicator);
            }
        }, 300);
    }, 2000);
}

// Export for use in popup
window.grepsrExtractor = {
    addExtractionIndicator
};

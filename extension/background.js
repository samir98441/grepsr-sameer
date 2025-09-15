// Background service worker for Grepsr Data Extractor

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
    console.log('Grepsr Data Extractor installed');
});

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'captureHTML') {
        captureActiveTabHTML()
            .then(html => sendResponse({ success: true, html }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true; // Keep message channel open for async response
    }
});

// Function to capture HTML from active tab
async function captureActiveTabHTML() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!tab) {
            throw new Error('No active tab found');
        }

        // Execute script to get HTML
        const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: () => {
                // Wait for page to be fully loaded
                if (document.readyState !== 'complete') {
                    return new Promise(resolve => {
                        window.addEventListener('load', () => {
                            resolve(document.documentElement.outerHTML);
                        });
                    });
                }
                return document.documentElement.outerHTML;
            }
        });

        return results[0].result;
    } catch (error) {
        console.error('Error capturing HTML:', error);
        throw error;
    }
}

// Optional: Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
    // This will open the popup, but we can add additional logic here if needed
    console.log('Extension icon clicked on tab:', tab.url);
});

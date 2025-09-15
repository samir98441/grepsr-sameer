document.addEventListener('DOMContentLoaded', function() {
    const instructionTextarea = document.getElementById('instruction');
    const sendBtn = document.getElementById('sendBtn');
    const btnText = document.querySelector('.btn-text');
    const loading = document.querySelector('.loading');
    const resultsSection = document.getElementById('results');
    const extractedDataDiv = document.getElementById('extractedData');
    const confidenceDiv = document.getElementById('confidence');
    const errorSection = document.getElementById('error');
    const errorMessage = document.getElementById('errorMessage');

    sendBtn.addEventListener('click', handleExtraction);
    instructionTextarea.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            handleExtraction();
        }
    });

    async function handleExtraction() {
        const instruction = instructionTextarea.value.trim();
        
        if (!instruction) {
            showError('Please enter an instruction');
            return;
        }

        setLoading(true);
        hideResults();
        hideError();

        try {
            // Get current tab info
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab) {
                throw new Error('No active tab found');
            }

            // Inject content script to get HTML
            const results = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: getPageHTML
            });

            const html = results[0].result;
            
            if (!html) {
                throw new Error('Could not capture page HTML');
            }

            // Send to backend
            const response = await fetch('http://localhost:3000/ingest', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    url: tab.url,
                    html: html,
                    instruction: instruction
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            displayResults(data);

        } catch (error) {
            console.error('Extraction error:', error);
            showError(error.message || 'An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    }

    function getPageHTML() {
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

    function setLoading(isLoading) {
        sendBtn.disabled = isLoading;
        btnText.style.display = isLoading ? 'none' : 'inline';
        loading.style.display = isLoading ? 'inline-flex' : 'none';
    }

    function displayResults(data) {
        hideError();
        
        // Display extracted data
        extractedDataDiv.innerHTML = '';
        if (data.extracted && Object.keys(data.extracted).length > 0) {
            Object.entries(data.extracted).forEach(([field, value]) => {
                const item = document.createElement('div');
                item.className = 'extracted-item';
                item.innerHTML = `
                    <span class="field-name">${field}</span>
                    <span class="field-value">${value || 'N/A'}</span>
                `;
                extractedDataDiv.appendChild(item);
            });
        } else {
            extractedDataDiv.innerHTML = '<p>No data extracted</p>';
        }

        // Display confidence scores
        confidenceDiv.innerHTML = '';
        if (data.confidence && Object.keys(data.confidence).length > 0) {
            const confidenceTitle = document.createElement('h4');
            confidenceTitle.textContent = 'Confidence Scores';
            confidenceTitle.style.marginBottom = '12px';
            confidenceTitle.style.fontSize = '14px';
            confidenceTitle.style.color = '#64748b';
            confidenceDiv.appendChild(confidenceTitle);

            Object.entries(data.confidence).forEach(([field, score]) => {
                const item = document.createElement('div');
                item.className = 'confidence-item';
                
                const percentage = Math.round(score * 100);
                item.innerHTML = `
                    <span class="field-name">${field}</span>
                    <div style="display: flex; align-items: center;">
                        <div class="confidence-bar">
                            <div class="confidence-fill" style="width: ${percentage}%"></div>
                        </div>
                        <span class="confidence-text">${percentage}%</span>
                    </div>
                `;
                confidenceDiv.appendChild(item);
            });
        }

        resultsSection.style.display = 'block';
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorSection.style.display = 'block';
        hideResults();
    }

    function hideError() {
        errorSection.style.display = 'none';
    }

    function hideResults() {
        resultsSection.style.display = 'none';
    }
});

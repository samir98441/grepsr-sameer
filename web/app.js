class RecordsApp {
    constructor() {
        this.currentPage = 1;
        this.limit = 10;
        this.totalPages = 1;
        this.currentSearch = '';
        this.apiBaseUrl = 'http://localhost:3000';
        
        this.initializeElements();
        this.attachEventListeners();
        this.loadRecords();
    }

    initializeElements() {
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.clearBtn = document.getElementById('clearBtn');
        this.sortBy = document.getElementById('sortBy');
        this.sortOrder = document.getElementById('sortOrder');
        
        this.totalRecordsEl = document.getElementById('totalRecords');
        this.avgConfidenceEl = document.getElementById('avgConfidence');
        this.uniqueUrlsEl = document.getElementById('uniqueUrls');
        
        this.loadingEl = document.getElementById('loading');
        this.errorEl = document.getElementById('error');
        this.errorTextEl = document.getElementById('errorText');
        this.retryBtn = document.getElementById('retryBtn');
        this.recordsListEl = document.getElementById('recordsList');
        
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.pageInfoEl = document.getElementById('pageInfo');
        
        this.modal = document.getElementById('recordModal');
        this.closeModalBtn = document.getElementById('closeModal');
        this.recordDetailsEl = document.getElementById('recordDetails');
    }

    attachEventListeners() {
        this.searchBtn.addEventListener('click', () => this.handleSearch());
        this.clearBtn.addEventListener('click', () => this.handleClear());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });
        
        this.sortBy.addEventListener('change', () => this.loadRecords());
        this.sortOrder.addEventListener('change', () => this.loadRecords());
        
        this.prevBtn.addEventListener('click', () => this.goToPage(this.currentPage - 1));
        this.nextBtn.addEventListener('click', () => this.goToPage(this.currentPage + 1));
        
        this.retryBtn.addEventListener('click', () => this.loadRecords());
        
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    async loadRecords() {
        this.showLoading();
        
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.limit,
                search: this.currentSearch
            });
            
            const response = await fetch(`${this.apiBaseUrl}/records?${params}`);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.displayRecords(data.records);
            this.updatePagination(data.pagination);
            this.updateStats(data.records);
            
        } catch (error) {
            this.showError(error.message);
        }
    }

    displayRecords(records) {
        this.hideLoading();
        this.hideError();
        
        if (records.length === 0) {
            this.recordsListEl.innerHTML = `
                <div style="padding: 60px 20px; text-align: center; color: #64748b;">
                    <h3>No records found</h3>
                    <p>Try adjusting your search criteria or add some data using the Chrome extension.</p>
                </div>
            `;
            return;
        }
        
        this.recordsListEl.innerHTML = records.map(record => this.createRecordHTML(record)).join('');
        
        // Attach click listeners to record items
        this.recordsListEl.querySelectorAll('.record-item').forEach((item, index) => {
            item.addEventListener('click', () => this.showRecordDetails(records[index]));
        });
    }

    createRecordHTML(record) {
        const date = new Date(record.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const avgConfidence = this.calculateAverageConfidence(record.confidence);
        const confidencePercentage = Math.round(avgConfidence * 100);
        
        const fieldsHTML = record.parsed_fields.map(field => 
            `<span class="field-tag">${field}</span>`
        ).join('');
        
        return `
            <div class="record-item" data-id="${record.id}">
                <div class="record-header">
                    <div class="record-url">${this.truncateText(record.url, 60)}</div>
                    <div class="record-date">${date}</div>
                </div>
                <div class="record-instruction">"${this.truncateText(record.instruction, 120)}"</div>
                <div class="record-fields">${fieldsHTML}</div>
                <div class="record-confidence">
                    <span>Confidence:</span>
                    <div class="confidence-bar">
                        <div class="confidence-fill" style="width: ${confidencePercentage}%"></div>
                    </div>
                    <span>${confidencePercentage}%</span>
                </div>
            </div>
        `;
    }

    async showRecordDetails(record) {
        try {
            // Fetch full record details if needed
            const response = await fetch(`${this.apiBaseUrl}/records/${record.id}`);
            const fullRecord = response.ok ? await response.json() : record;
            
            this.recordDetailsEl.innerHTML = this.createRecordDetailsHTML(fullRecord);
            this.modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            
        } catch (error) {
            console.error('Error loading record details:', error);
            this.recordDetailsEl.innerHTML = this.createRecordDetailsHTML(record);
            this.modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    }

    createRecordDetailsHTML(record) {
        const date = new Date(record.created_at).toLocaleString();
        
        const extractedHTML = Object.entries(record.extracted).map(([field, value]) => `
            <div class="extracted-item">
                <span class="field-name">${field}</span>
                <span class="field-value">${value || 'N/A'}</span>
            </div>
        `).join('');
        
        const confidenceHTML = Object.entries(record.confidence).map(([field, score]) => {
            const percentage = Math.round(score * 100);
            return `
                <div class="confidence-item">
                    <span class="field-name">${field}</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <div class="confidence-bar">
                            <div class="confidence-fill" style="width: ${percentage}%"></div>
                        </div>
                        <span>${percentage}%</span>
                    </div>
                </div>
            `;
        }).join('');
        
        return `
            <div class="detail-section">
                <h3>URL</h3>
                <div class="detail-content">
                    <a href="${record.url}" target="_blank" rel="noopener noreferrer">${record.url}</a>
                </div>
            </div>
            
            <div class="detail-section">
                <h3>Instruction</h3>
                <div class="detail-content">${record.instruction}</div>
            </div>
            
            <div class="detail-section">
                <h3>Extracted Data</h3>
                <div class="extracted-data">${extractedHTML}</div>
            </div>
            
            <div class="detail-section">
                <h3>Confidence Scores</h3>
                <div class="confidence-details">${confidenceHTML}</div>
            </div>
            
            <div class="detail-section">
                <h3>Metadata</h3>
                <div class="detail-content">
                    <p><strong>Record ID:</strong> ${record.id}</p>
                    <p><strong>Created:</strong> ${date}</p>
                    <p><strong>Fields:</strong> ${record.parsed_fields.join(', ')}</p>
                </div>
            </div>
        `;
    }

    closeModal() {
        this.modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    updatePagination(pagination) {
        this.currentPage = pagination.page;
        this.totalPages = pagination.pages;
        
        this.prevBtn.disabled = this.currentPage <= 1;
        this.nextBtn.disabled = this.currentPage >= this.totalPages;
        
        this.pageInfoEl.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
    }

    updateStats(records) {
        this.totalRecordsEl.textContent = records.length;
        
        if (records.length > 0) {
            const avgConfidence = records.reduce((sum, record) => 
                sum + this.calculateAverageConfidence(record.confidence), 0
            ) / records.length;
            
            this.avgConfidenceEl.textContent = `${Math.round(avgConfidence * 100)}%`;
            
            const uniqueUrls = new Set(records.map(r => r.url)).size;
            this.uniqueUrlsEl.textContent = uniqueUrls;
        } else {
            this.avgConfidenceEl.textContent = '0%';
            this.uniqueUrlsEl.textContent = '0';
        }
    }

    calculateAverageConfidence(confidence) {
        const values = Object.values(confidence);
        return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    }

    goToPage(page) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
            this.loadRecords();
        }
    }

    handleSearch() {
        this.currentSearch = this.searchInput.value.trim();
        this.currentPage = 1;
        this.loadRecords();
    }

    handleClear() {
        this.searchInput.value = '';
        this.currentSearch = '';
        this.currentPage = 1;
        this.loadRecords();
    }

    showLoading() {
        this.loadingEl.style.display = 'flex';
        this.errorEl.style.display = 'none';
        this.recordsListEl.innerHTML = '';
    }

    hideLoading() {
        this.loadingEl.style.display = 'none';
    }

    showError(message) {
        this.hideLoading();
        this.errorTextEl.textContent = message;
        this.errorEl.style.display = 'block';
        this.recordsListEl.innerHTML = '';
    }

    hideError() {
        this.errorEl.style.display = 'none';
    }

    truncateText(text, maxLength) {
        return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new RecordsApp();
});

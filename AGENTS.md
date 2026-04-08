# Google Maps Lead Extractor - Agent Guidelines

This is a Chrome Extension (Manifest V3) project for extracting business lead data from Google Maps search results.

---

## Project Overview

- **Type**: Chrome Extension (Manifest V3)
- **Purpose**: Scrapes Google Maps listings and exports business data as CSV
- **Main File**: `content.js` - contains all scraping logic
- **Entry Point**: `manifest.json` defines content scripts injected on `https://www.google.com/maps/*`

---

## Build/Test Commands

This project has no build step or test framework. To test:

1. Open `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select this project folder
5. Reload the extension after any code changes

To regenerate icons (if needed):
```bash
node generate-icons.js
```

---

## Code Style Guidelines

### General Principles

- Use strict mode (`'use strict'`) in all JavaScript files
- Use ES6+ syntax (const, let, arrow functions, template literals)
- Prefer async/await over raw promises for readability
- Wrap all code in an IIFE to avoid global scope pollution

### Naming Conventions

```javascript
// Variables: camelCase
let extractedData = [];
const searchQuery = 'restaurants';

// Constants: SCREAMING_SNAKE_CASE
const MAX_SCROLL_ATTEMPTS = 8;
const EXTRACT_BTN_ID = 'gmaps-extractor-btn';

// Functions: camelCase, descriptive names
function extractPhone() { ... }
function randomDelay(min, max) { ... }

// CSS selectors: kebab-case for clarity
'.m6QErb.WNBkOb'
'[data-item-id="address"]'
```

### JavaScript Best Practices

```javascript
// Good: Use const for values that don't change
const url = window.location.href;

// Good: Check for null/undefined explicitly
if (element && element.offsetHeight > 0) { ... }

// Good: Use template literals for strings
const filename = `gmaps-leads-${query}-${date}.csv`;

// Good: Handle errors gracefully
try {
  link.element.click();
  await waitForPanelToLoad();
} catch (error) {
  console.error('Error:', error);
  await goBackToResults();
}
```

### DOM Manipulation

- Use `querySelector`/`querySelectorAll` for DOM queries
- Cache DOM references when used multiple times
- Check element visibility before interacting

```javascript
// Cache DOM references
const btn = document.getElementById(EXTRACT_BTN_ID);
if (btn) {
  btn.innerHTML = '...';
  btn.addEventListener('click', handler);
}

// Check visibility
const rect = element.getBoundingClientRect();
if (rect.width > 0 && rect.height > 0) { ... }
```

### CSS Guidelines

```css
/* Use specific selectors to avoid conflicts with Google Maps */
#gmaps-extractor-container { ... }
#gmaps-extractor-btn { ... }

/* Use !important sparingly - only for z-index and critical overrides */
z-index: 999999 !important;
```

### Error Handling

```javascript
// Always wrap async operations in try/catch
async function extractListing() {
  try {
    link.element.click();
    await randomDelay(1000, 1500);
    const data = extractListingData();
    return data;
  } catch (error) {
    console.error('Extraction failed:', error);
    await goBackToResults(); // Always try to recover state
    return null;
  }
}

// Check values exist before processing
if (!listingData.Name) {
  // Skip invalid entries
}
```

### Performance Tips

- Use random delays (300-600ms) to avoid rate limiting
- Batch DOM queries where possible
- Use Set for tracking processed items (faster than array.includes)
- Minimize innerHTML assignments during extraction

### Chrome Extension Specific

- Content scripts run in isolated world - no access to page JS variables
- Use `data-item-id` attributes for reliable element selection
- Listen to `document_idle` for DOM ready
- Handle both page navigation and SPA state changes

---

## File Structure

```
gmaps-extractor/
├── manifest.json      # Extension configuration
├── content.js        # Main scraping logic (entry point)
├── popup.html/js     # Extension popup UI
├── styles.css        # Floating button styles
├── background.js      # Service worker (minimal)
└── icons/            # Extension icons (PNG)
```

---

## Key Functions Reference

| Function | Purpose |
|----------|---------|
| `extractListingData()` | Extracts all 24 fields from current place page |
| `getAllListingLinks()` | Finds all business links in results |
| `scrollResultsList()` | Auto-scrolls to load more results |
| `goBackToResults()` | Closes place detail panel |
| `downloadCSV()` | Triggers file download |

---

## Common Issues & Solutions

1. **Selector not found**: Use DevTools to inspect Google Maps DOM structure
2. **Rate limiting**: Increase randomDelay values
3. **Page navigation**: Track original URL and re-navigate if needed
4. **Ad blocker interference**: Errors from blocked requests are normal, ignore them

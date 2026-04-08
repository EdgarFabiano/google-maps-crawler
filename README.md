# Google Maps Lead Extractor

A Chrome Extension (Manifest V3) that extracts business lead data from Google Maps and exports it as a CSV file.

## Features

- Extracts 24+ data fields per business listing
- Auto-scrolls to load all visible results
- Handles rate limiting with random delays
- Exports UTF-8 CSV with BOM for Excel compatibility
- Progress indicator during extraction
- Works with Brazilian Portuguese Google Maps

## Data Fields Extracted

| Field | Description |
|-------|-------------|
| Name | Business name |
| Description | Editorial description |
| Fulladdress | Complete address |
| Street | Street and number |
| Municipality | City/neighborhood |
| Categories | Business categories |
| Phone | Primary phone |
| Phones | All phone numbers |
| Claimed | YES/NO if business claimed |
| Review Count | Number of reviews |
| Average Rating | Star rating (e.g., 4.9) |
| Review URL | Link to reviews |
| Google Maps URL | Direct maps link |
| Latitude/Longitude | Coordinates |
| Website | Business website |
| Domain | Website domain |
| Opening Hours | Weekly schedule |
| Featured Image | Main photo URL |
| Cid | Google Maps CID |
| Fid | Internal ID |
| Place Id | Google Place ID |

## Installation

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the extension folder

## Usage

1. Navigate to [Google Maps](https://www.google.com/maps)
2. Search for businesses (e.g., "restaurantes em Brasília")
3. Click the blue **"Extract Leads"** button in the bottom-right corner
4. Wait while the extension:
   - Scans visible results
   - Auto-scrolls to load more
   - Clicks each listing
   - Extracts data
   - Navigates back
5. CSV file downloads automatically when complete

## CSV Output

Files are saved as `gmaps-leads-{query}-{date}.csv` (e.g., `gmaps-leads-restaurantes-2026-04-08.csv`)

The CSV includes:
- UTF-8 encoding with BOM (Excel compatible)
- All fields wrapped in double quotes
- Special characters preserved (ã, ç, etc.)

## Troubleshooting

**No listings found**
- Make sure you're on a Google Maps search results page
- Try scrolling down manually to load results

**Extension not appearing**
- Reload the extension from `chrome://extensions`
- Make sure the extension is enabled

**Page navigation issues**
- The extension uses Escape key to close panels
- If extraction gets stuck, manually navigate back to search results

**Rate limiting**
- The extension adds random delays (300-600ms) between actions
- If blocked, wait a few minutes before trying again

## File Structure

```
gmaps-extractor/
├── manifest.json      # Extension configuration
├── content.js         # Main scraping logic
├── styles.css         # Floating button styles
├── popup.html         # Instructions popup
├── popup.js           # Popup logic
├── background.js      # Service worker
├── icons/             # Extension icons
└── generate-icons.js  # Icon generator
```

## Technical Notes

- Manifest V3 Chrome Extension
- Content scripts injected on `https://www.google.com/maps/*`
- Uses MutationObserver for dynamic content
- No external dependencies
- Works offline after installation

## License

MIT

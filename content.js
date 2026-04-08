(function() {
  'use strict';

  const EXTRACT_BTN_ID = 'gmaps-extractor-btn';
  const PROGRESS_CLASS = 'gmaps-extractor-progress';
  const CONTAINER_ID = 'gmaps-extractor-container';

  let isExtracting = false;
  let extractedData = [];

  function createFloatingButton() {
    if (document.getElementById(EXTRACT_BTN_ID)) return;

    const container = document.createElement('div');
    container.id = CONTAINER_ID;
    
    const button = document.createElement('button');
    button.id = EXTRACT_BTN_ID;
    button.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      <span class="btn-text">Extract Leads</span>
    `;
    
    const progress = document.createElement('div');
    progress.className = `${PROGRESS_CLASS} hidden`;
    
    container.appendChild(button);
    container.appendChild(progress);
    document.body.appendChild(container);

    button.addEventListener('click', startExtraction);
  }

  function randomDelay(min = 300, max = 600) {
    return new Promise(resolve => {
      const delay = Math.floor(Math.random() * (max - min + 1)) + min;
      setTimeout(resolve, delay);
    });
  }

  function getSearchQuery() {
    const url = new URL(window.location.href);
    let query = url.searchParams.get('q') || 
                 url.searchParams.get('query') ||
                 url.searchParams.get('daddr') ||
                 '';
    
    if (!query) {
      const pathMatch = window.location.pathname.match(/\/search\/([^/]+)/);
      if (pathMatch) {
        query = decodeURIComponent(pathMatch[1]).replace(/\+/g, ' ');
      }
    }
    
    if (!query && document.title) {
      const titleMatch = document.title.match(/^(.+?)\s*[-–|]\s*Google Maps/);
      if (titleMatch) {
        query = titleMatch[1].trim();
      }
    }
    
    return decodeURIComponent(query).trim();
  }

  function extractCidFromUrl(url) {
    const match = url.match(/[?&]cid=(\d+)/);
    return match ? match[1] : '';
  }

  function extractFidFromUrl(url) {
    return '';
  }

  function extractPlaceId() {
    const placeIdMatch = document.body.innerHTML.match(/"bplor"\s*:\s*"(ChIJ[^"]+)"/);
    if (placeIdMatch) return placeIdMatch[1];
    return '';
  }

  function extractLatLng() {
    const match = window.location.href.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (match) {
      return { lat: match[1], lng: match[2] };
    }
    return { lat: '', lng: '' };
  }

  function extractName() {
    const el = document.querySelector('h1.DUwDvf');
    if (el) return el.textContent.trim();
    
    const allH1 = document.querySelectorAll('h1');
    for (const h1 of allH1) {
      const text = h1.textContent.trim();
      if (text && text.length < 200 && !text.includes('Google')) {
        return text;
      }
    }
    return '';
  }

  function extractDescription() {
    return '';
  }

  function extractAddress() {
    const addrEl = document.querySelector('[data-item-id="address"]');
    if (addrEl) {
      const text = addrEl.querySelector('.Io6YTe')?.textContent?.trim();
      if (text) return text;
      const text2 = addrEl.textContent.trim();
      if (text2) return text2;
    }
    return '';
  }

  function parseAddress(fullAddress) {
    if (!fullAddress) return { street: '', municipality: '' };
    
    const parts = fullAddress.split(/[,–-]/).map(p => p.trim()).filter(p => p);
    const street = parts[0] || '';
    const municipality = parts.slice(1).join(', ') || '';
    
    return { street, municipality };
  }

  function extractCategories() {
    const categoryEl = document.querySelector('.DkEtL, .DkEtEf, button.DkEaL');
    if (categoryEl) {
      return categoryEl.textContent.trim();
    }
    
    const categoryBtns = document.querySelectorAll('button.DkEaL');
    if (categoryBtns.length > 0) {
      return Array.from(categoryBtns).map(b => b.textContent.trim()).join(', ');
    }
    return '';
  }

  function extractTimeZone() {
    return 'America/Sao_Paulo';
  }

  function extractAmenities() {
    const amenities = [];
    const amenityEls = document.querySelectorAll('.E0DTEd .LTs0Rc');
    amenityEls.forEach(el => {
      const text = el.textContent.trim();
      if (text && !amenities.includes(text)) {
        amenities.push(text);
      }
    });
    return amenities.join(', ');
  }

  function extractPhones() {
    const phones = [];
    const phoneEl = document.querySelector('[data-item-id^="phone"]');
    if (phoneEl) {
      const text = phoneEl.querySelector('.Io6YTe')?.textContent?.trim();
      if (text) phones.push(text);
    }
    return phones.join(', ');
  }

  function extractPhone() {
    return extractPhones();
  }

  function extractClaimedStatus() {
    return 'NO';
  }

  function extractReviewCount() {
    const reviewMatch = document.body.innerHTML.match(/\((\d[\d.,]*)\)/);
    if (reviewMatch) {
      return parseInt(reviewMatch[1].replace(/[.,]/g, '')) || 0;
    }
    
    const reviewEl = document.querySelector('.HHrUdb span:last-child, .jANrlb span:last-child');
    if (reviewEl) {
      const text = reviewEl.textContent;
      const match = text.match(/([\d.,]+)/);
      if (match) return parseInt(match[1].replace(/\./g, '').replace(/,/g, '')) || 0;
    }
    return 0;
  }

  function extractRating() {
    const ratingEl = document.querySelector('.fontDisplayLarge');
    if (ratingEl) {
      const text = ratingEl.textContent.trim();
      const match = text.match(/([\d.,]+)/);
      if (match) return parseFloat(match[1].replace(',', '.')) || 0;
    }
    
    const ratingMatch = document.body.innerText.match(/^([\d,.]+)\s*\(/m);
    if (ratingMatch) return parseFloat(ratingMatch[1].replace(',', '.')) || 0;
    
    return 0;
  }

  function constructReviewUrl() {
    const placeId = extractPlaceId();
    const query = encodeURIComponent(getSearchQuery());
    if (placeId) {
      return `https://search.google.com/local/reviews?placeid=${placeId}&q=${query}&authuser=0&hl=pt&gl=BR`;
    }
    return '';
  }

  function extractWebsite() {
    const websiteEl = document.querySelector('[data-item-id="authority"]');
    if (websiteEl) {
      const link = websiteEl.closest('a') || websiteEl;
      const href = link.href;
      if (href && !href.includes('google.com')) {
        return href.split('?')[0];
      }
    }
    
    const allLinks = document.querySelectorAll('a[href^="http"]:not([href*="google.com"]):not([href*="maps.google"])');
    for (const a of allLinks) {
      const href = a.href;
      if (href && (href.includes('.com') || href.includes('.br') || href.includes('.net'))) {
        return href.split('?')[0];
      }
    }
    return '';
  }

  function extractDomain(website) {
    if (!website) return '';
    try {
      const url = new URL(website);
      return url.hostname.replace(/^www\./, '');
    } catch {
      const match = website.match(/(?:https?:\/\/)?(?:www\.)?([^\/]+)/);
      return match ? match[1] : '';
    }
  }

  function extractOpeningHours() {
    const hours = [];
    const rows = document.querySelectorAll('.eK4R0e tr');
    rows.forEach(row => {
      const day = row.querySelector('td:first-child')?.textContent?.trim();
      const times = row.querySelectorAll('li');
      if (day && times.length > 0) {
        const timeTexts = Array.from(times).map(li => li.textContent.trim()).join(', ');
        hours.push(`${day}: [${timeTexts}]`);
      }
    });
    return hours.join(', ');
  }

  function extractFeaturedImage() {
    const imgEl = document.querySelector('.RZ66Rb img, .hero-image img, .FpR50 img');
    if (imgEl) {
      const src = imgEl.src || imgEl.getAttribute('data-src');
      if (src) return src.split('?')[0];
    }
    
    const imgMatch = document.body.innerHTML.match(/src="(https:\/\/lh3\.googleusercontent\.com[^"]+)"/);
    if (imgMatch) return imgMatch[1].split('?')[0];
    return '';
  }

  function extractListingData() {
    const url = window.location.href;
    
    return {
      Name: extractName(),
      Description: extractDescription(),
      Fulladdress: extractAddress(),
      Street: parseAddress(extractAddress()).street,
      Municipality: parseAddress(extractAddress()).municipality,
      Categories: extractCategories(),
      'Time Zone': extractTimeZone(),
      Amenities: extractAmenities(),
      Phone: extractPhone(),
      Phones: extractPhones(),
      Claimed: extractClaimedStatus(),
      'Review Count': extractReviewCount(),
      'Average Rating': extractRating(),
      'Review URL': constructReviewUrl(),
      'Google Maps URL': url,
      Latitude: extractLatLng().lat,
      Longitude: extractLatLng().lng,
      Website: extractWebsite(),
      Domain: extractDomain(extractWebsite()),
      'Opening Hours': extractOpeningHours(),
      'Featured Image': extractFeaturedImage(),
      Cid: extractCidFromUrl(url),
      Fid: extractFidFromUrl(url),
      'Place Id': extractPlaceId()
    };
  }

  async function scrollResultsList() {
    let scrolled = false;
    
    const scrollContainers = [
      document.querySelector('.m6QErb[aria-label]'),
      document.querySelector('[role="feed"]'),
      document.querySelector('.siAUzd-neVct'),
      document.querySelector('[class*="scrollable"]'),
      document.querySelector('#content')
    ];
    
    for (const container of scrollContainers) {
      if (container && container.scrollHeight > container.clientHeight + 100) {
        const prevScrollTop = container.scrollTop;
        container.scrollTop = container.scrollHeight;
        
        await randomDelay(300, 500);
        
        if (container.scrollTop !== prevScrollTop) {
          scrolled = true;
        }
        break;
      }
    }
    
    if (!scrolled) {
      window.scrollTo(0, document.body.scrollHeight);
      await randomDelay(300, 500);
      scrolled = true;
    }
    
    return scrolled;
  }

  async function getAllListingLinks() {
    const links = [];
    const seenUrls = new Set();
    
    const resultItems = document.querySelectorAll(
      'a[href*="/place/"], a[href*="!4d"], a[href*="!5d"], ' +
      '[data-result-index], [class*="section-result"], ' +
      '.HDvjye, .NfHQxe, .hdXUMe, .qDWjKc, .rLLShG'
    );
    
    resultItems.forEach((item, index) => {
      let link = item;
      if (item.tagName !== 'A') {
        link = item.querySelector('a') || item.closest('a');
      }
      
      if (link && link.href && !seenUrls.has(link.href)) {
        const href = link.href;
        if (href.includes('google.com/maps') && !href.includes('/search')) {
          seenUrls.add(href);
          
          let cid = '';
          const cidMatch = href.match(/[?&]cid=(\d+)/);
          if (cidMatch) cid = cidMatch[1];
          
          links.push({
            href: href,
            cid: cid || String(index),
            element: link
          });
        }
      }
    });
    
    const allAnchors = document.querySelectorAll('a');
    allAnchors.forEach(a => {
      const href = a.href;
      if (!href || seenUrls.has(href)) return;
      
      if (href.includes('google.com/maps/place/') || href.match(/!4d/)) {
        seenUrls.add(href);
        
        let cid = '';
        const cidMatch = href.match(/[?&]cid=(\d+)/);
        if (cidMatch) cid = cidMatch[1];
        
        links.push({
          href: href,
          cid: cid || '',
          element: a
        });
      }
    });
    
    return links;
  }

  function updateProgress(current, total, status = 'Extracting') {
    const btn = document.getElementById(EXTRACT_BTN_ID);
    const progress = document.querySelector(`.${PROGRESS_CLASS}`);
    
    if (btn) {
      btn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin">
          <circle cx="12" cy="12" r="10" stroke-dasharray="30 70"/>
        </svg>
        <span class="btn-text">${status}... ${current}/${total}</span>
      `;
    }
    
    if (progress) {
      progress.classList.remove('hidden');
      progress.textContent = `${status}: ${current}/${total}`;
      progress.style.width = `${(current / total) * 100}%`;
    }
  }

  function resetButton() {
    const btn = document.getElementById(EXTRACT_BTN_ID);
    const progress = document.querySelector(`.${PROGRESS_CLASS}`);
    
    if (btn) {
      btn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        <span class="btn-text">Extract Leads</span>
      `;
    }
    
    if (progress) {
      progress.classList.add('hidden');
      progress.style.width = '0%';
    }
    
    isExtracting = false;
  }

  function escapeCSVField(value) {
    if (value === null || value === undefined) return '';
    const str = String(value);
    return `"${str.replace(/"/g, '""')}"`;
  }

  function generateCSV(data) {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const BOM = '\uFEFF';
    const csvRows = [];
    
    csvRows.push(headers.map(h => escapeCSVField(h)).join(','));
    
    for (const row of data) {
      const values = headers.map(header => escapeCSVField(row[header] || ''));
      csvRows.push(values.join(','));
    }
    
    return BOM + csvRows.join('\n');
  }

  function downloadCSV(csvContent, filename) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function startExtraction() {
    if (isExtracting) return;
    
    isExtracting = true;
    extractedData = [];
    
    const searchQuery = getSearchQuery();
    const originalUrl = window.location.href.split('?')[0];

    const btn = document.getElementById(EXTRACT_BTN_ID);
    if (btn) btn.disabled = true;

    let allLinks = [];
    let scrollAttempts = 0;
    const maxScrollAttempts = 8;

    while (scrollAttempts < maxScrollAttempts) {
      const links = await getAllListingLinks();
      links.forEach(link => {
        if (!allLinks.some(l => l.href === link.href)) {
          allLinks.push(link);
        }
      });
      
      const hasMore = await scrollResultsList();
      if (!hasMore && scrollAttempts > 3) break;
      scrollAttempts++;
      
      updateProgress(0, allLinks.length || 1, 'Scanning');
    }

    if (allLinks.length === 0) {
      alert('No listings found. Make sure you are on a Google Maps search results page with visible results.');
      resetButton();
      if (btn) btn.disabled = false;
      return;
    }

    const processedUrls = new Set();
    let currentIndex = 0;
    
    while (currentIndex < allLinks.length) {
      const link = allLinks[currentIndex];
      
      if (processedUrls.has(link.href)) {
        currentIndex++;
        continue;
      }
      processedUrls.add(link.href);
      
      updateProgress(currentIndex + 1, allLinks.length, 'Extracting');
      
      try {
        link.element.scrollIntoView({ behavior: 'instant', block: 'center' });
        await randomDelay(200, 400);
        
        link.element.click();
        await randomDelay(1000, 1500);
        
        const loaded = await waitForPanelToLoad();
        
        if (loaded) {
          const listingData = extractListingData();
          if (listingData.Name) {
            extractedData.push(listingData);
          }
        }
        
        await goBackToResults();
        await randomDelay(600, 1000);
        
      } catch (error) {
        console.error('Error extracting listing:', error);
        await goBackToResults();
        await randomDelay(800, 1200);
      }
      
      currentIndex++;
    }

    if (extractedData.length > 0) {
      const csv = generateCSV(extractedData);
      const date = new Date().toISOString().split('T')[0];
      const safeQuery = searchQuery.replace(/[^a-zA-Z0-9]/g, '-').substring(0, 30) || 'results';
      const filename = `gmaps-leads-${safeQuery}-${date}.csv`;
      
      downloadCSV(csv, filename);
    }

    resetButton();
    if (btn) btn.disabled = false;
    
    alert(`Extraction complete! ${extractedData.length} listings exported.`);
  }

  async function waitForPanelToLoad() {
    const maxWait = 8000;
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWait) {
      const h1 = document.querySelector('h1.DUwDvf');
      if (h1 && h1.textContent.trim().length > 2) {
        await randomDelay(400, 600);
        return true;
      }
      
      await randomDelay(200, 400);
    }
    
    return false;
  }

  async function goBackToResults() {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await randomDelay(400, 600);
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
    await randomDelay(600, 1000);
  }

  function init() {
    if (window.location.href.includes('google.com/maps')) {
      if (document.readyState === 'complete') {
        setTimeout(createFloatingButton, 1500);
      } else {
        window.addEventListener('load', () => {
          setTimeout(createFloatingButton, 1500);
        });
      }

      const observer = new MutationObserver(() => {
        if (!document.getElementById(EXTRACT_BTN_ID)) {
          createFloatingButton();
        }
      });
      
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

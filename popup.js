document.addEventListener('DOMContentLoaded', function() {
  const openMapsBtn = document.getElementById('openMapsBtn');
  const openLeadsBtn = document.getElementById('openLeads');
  
  if (openMapsBtn) {
    openMapsBtn.addEventListener('click', function() {
      chrome.tabs.create({
        url: 'https://www.google.com/maps'
      });
    });
  }
  
  if (openLeadsBtn) {
    openLeadsBtn.addEventListener('click', function() {
      chrome.tabs.create({
        url: chrome.runtime.getURL('leads.html')
      });
    });
  }
});

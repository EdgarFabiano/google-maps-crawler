document.addEventListener('DOMContentLoaded', function() {
  const openMapsBtn = document.getElementById('openMapsBtn');
  
  if (openMapsBtn) {
    openMapsBtn.addEventListener('click', function() {
      chrome.tabs.create({
        url: 'https://www.google.com/maps'
      });
    });
  }
});

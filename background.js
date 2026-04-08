chrome.runtime.onInstalled.addListener(function() {
  console.log('Google Maps Lead Extractor installed');
});

chrome.action.onClicked.addListener(function(tab) {
  chrome.tabs.sendMessage(tab.id, { action: 'startExtraction' });
});

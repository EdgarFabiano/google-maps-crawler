(function() {
  'use strict';

  let leads = [];
  let currentLead = null;

  const CSV_FIELDS = {
    name: ['name', 'business name', 'establishment name', 'nome'],
    phone: ['phone', 'phones', 'telephone', 'telefone'],
    website: ['website', 'domain', 'site'],
    address: ['address', 'fulladdress', 'full address', 'endereço'],
    category: ['category', 'categories', 'categoria', 'type'],
    neighborhood: ['neighborhood', 'bairro', 'locality', 'area']
  };

  function parseCSV(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const text = e.target.result;
          const lines = text.split(/\r?\n/).filter(line => line.trim());
          
          if (lines.length < 2) {
            resolve([]);
            return;
          }

          const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());
          const fieldMap = mapCSVFields(headers);
          
          const leadsData = [];
          const seenLeads = new Set();
          
          for (let i = 1; i < lines.length; i++) {
            const values = parseCSVLine(lines[i]);
            if (values.length === 0 || values.every(v => !v.trim())) continue;
            
            const lead = {};
            for (const [field, indices] of Object.entries(fieldMap)) {
              if (indices.length > 0) {
                lead[field] = values[indices[0]] || '';
              }
            }
            
            const phoneKey = sanitizePhone(lead.phone);
            const nameKey = (lead.name || '').toLowerCase().trim();
            const uniqueKey = phoneKey ? phoneKey : nameKey;
            
            if (uniqueKey && !seenLeads.has(uniqueKey)) {
              seenLeads.add(uniqueKey);
              leadsData.push(lead);
            }
          }
          
          resolve(leadsData);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  function mapCSVFields(headers) {
    const fieldMap = {};
    
    for (const [field, aliases] of Object.entries(CSV_FIELDS)) {
      const indices = [];
      headers.forEach((header, index) => {
        if (aliases.includes(header)) {
          indices.push(index);
        }
      });
      fieldMap[field] = indices;
    }
    
    return fieldMap;
  }

  function sanitizePhone(phone) {
    if (!phone) return '';
    return phone.replace(/[\s\-\(\)\+]/g, '');
  }

  function generateWhatsAppLink(phone, message) {
    const cleanPhone = sanitizePhone(phone);
    if (!cleanPhone) return '';
    const encodedMessage = encodeURIComponent(message || '');
    return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
  }

  function generateMessage(lead) {
    const nome = lead.name || '';
    const categoria = lead.category || '';
    const bairro = lead.neighborhood || '';
    
    return `Olá, tudo bem? Me chamo Edgar 👋

Encontrei o ${nome} no Google Maps mas vi que não existe um site institucional para o negócio de vocês.

Trabalho com criação de sites profissionais. Fica pronto em até 3 dias úteis, você não paga nada para criação, somente uma manutenção mensal que inclui hospedagem, domínio, pequenos ajustes e integração com WhatsApp.

Posso mandar mais detalhes? 🚀`;
  }

  function renderTable(leadsData) {
    const tbody = document.getElementById('leadsBody');
    tbody.innerHTML = '';

    if (leadsData.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="no-data">No leads found in CSV</td></tr>';
      return;
    }

    leadsData.forEach((lead, index) => {
      const tr = document.createElement('tr');
      tr.dataset.index = index;
      
      const cleanPhone = sanitizePhone(lead.phone);
      const waLink = cleanPhone ? generateWhatsAppLink(cleanPhone, '') : '#';
      
      tr.innerHTML = `
        <td>${lead.name || '-'}</td>
        <td>${lead.phone || '-'}</td>
        <td>${lead.website || '-'}</td>
        <td>${lead.address || '-'}</td>
        <td>${cleanPhone ? `<a href="${waLink}" class="wa-btn" target="_blank">Chat</a>` : '-'}</td>
      `;
      
      tbody.appendChild(tr);
    });
  }

  function selectLead(lead) {
    currentLead = lead;
    
    document.querySelectorAll('#leadsBody tr').forEach(tr => {
      tr.classList.remove('selected');
    });
    
    const index = leads.indexOf(lead);
    if (index >= 0) {
      const row = document.querySelector(`#leadsBody tr[data-index="${index}"]`);
      if (row) row.classList.add('selected');
    }
    
    renderLeadDetails(lead);
  }

  function renderLeadDetails(lead) {
    const panel = document.getElementById('detailsPanel');
    
    if (!lead) {
      panel.innerHTML = `
        <div class="empty-state">
          <p>Select a lead to view details</p>
        </div>
      `;
      return;
    }

    const message = generateMessage(lead);
    const cleanPhone = sanitizePhone(lead.phone);
    const waLink = generateWhatsAppLink(cleanPhone, message);

    panel.innerHTML = `
      <div class="lead-details active">
        <div class="lead-title">${lead.name || 'Unknown'}</div>
        
        <div class="detail-row">
          <span class="detail-label">Category:</span>
          <span class="detail-value">${lead.category || '-'}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Neighborhood:</span>
          <span class="detail-value">${lead.neighborhood || '-'}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Phone:</span>
          <span class="detail-value">
            ${lead.phone || '-'}
            ${lead.phone ? `<button class="copy-icon-btn" data-copy="${lead.phone}" title="Copy phone">📋</button>` : ''}
          </span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Website:</span>
          <span class="detail-value">${lead.website ? `<a href="${lead.website}" target="_blank">${lead.website}</a>` : '-'}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Address:</span>
          <span class="detail-value">${lead.address || '-'}</span>
        </div>
        
        <div class="message-section">
          <h3>Outreach Message</h3>
          <textarea id="messageText">${message}</textarea>
          <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap;">
            ${cleanPhone ? `<a href="${waLink}" class="open-whatsapp-btn" target="_blank" id="openWhatsAppBtn">Open WhatsApp</a>` : ''}
            <button id="copyMessageBtn" class="copy-btn">Copy to Clipboard</button>
          </div>
        </div>
      </div>
    `;

    const messageText = document.getElementById('messageText');
    const openWhatsAppBtn = document.getElementById('openWhatsAppBtn');
    const copyBtn = document.getElementById('copyMessageBtn');
    
    messageText.addEventListener('input', function() {
      if (cleanPhone) {
        openWhatsAppBtn.href = generateWhatsAppLink(cleanPhone, this.value);
      }
    });
    
    copyBtn.addEventListener('click', function() {
      navigator.clipboard.writeText(messageText.value).then(() => {
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.textContent = originalText;
        }, 1500);
      });
    });
  }

  function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const label = document.querySelector('.upload-section label');
    label.textContent = file.name;

    parseCSV(file)
      .then(leadsData => {
        leads = leadsData;
        renderTable(leads);
        
        document.getElementById('detailsPanel').innerHTML = `
          <div class="empty-state">
            <p>Select a lead to view details</p>
          </div>
        `;
      })
      .catch(error => {
        console.error('Error parsing CSV:', error);
        alert('Error parsing CSV file');
      });
  }

  function handleTableClick(event) {
    const row = event.target.closest('tr');
    if (!row || row.querySelector('td')?.classList.contains('no-data')) return;
    
    const index = parseInt(row.dataset.index, 10);
    if (index >= 0 && index < leads.length) {
      selectLead(leads[index]);
    }
  }

  document.getElementById('csvFile').addEventListener('change', handleFileSelect);
  document.getElementById('leadsBody').addEventListener('click', handleTableClick);
  document.getElementById('detailsPanel').addEventListener('click', function(event) {
    const copyBtn = event.target.closest('.copy-icon-btn');
    if (copyBtn) {
      const textToCopy = copyBtn.dataset.copy;
      navigator.clipboard.writeText(textToCopy).then(() => {
        copyBtn.textContent = '✓';
        setTimeout(() => {
          copyBtn.textContent = '📋';
        }, 1500);
      });
    }
  });
})();

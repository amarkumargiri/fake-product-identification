
// ============================================================
//  SIMPLE BLOCKCHAIN SIMULATION
// ============================================================

// A "Block" has: index, timestamp, data, previousHash, hash
function simpleHash(str) {
  // A simple deterministic hash function (not cryptographic, just for demo)
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  // Convert to hex-like string
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  // Make it look more like a real hash
  return (hex + simpleHashExtra(str)).substring(0, 64);
}

function simpleHashExtra(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return Math.abs(h).toString(16).padStart(56, '0');
}

function createBlock(index, data, previousHash) {
  const timestamp = new Date().toISOString();
  const blockContent = index + timestamp + JSON.stringify(data) + previousHash;
  const hash = simpleHash(blockContent);
  return { index, timestamp, data, previousHash, hash };
}

// BLOCKCHAIN: starts with genesis block
const blockchain = [
  createBlock(0, { type: "GENESIS", message: "BlockVerify Chain Initialized" }, "0000000000000000")
];

// All registered product IDs stored here for fast lookup
const productRegistry = {};

let verificationCount = 0;

// ============================================================
//  UNIQUE ID GENERATOR
// ============================================================
function generateProductId(name, brand, serial) {
  const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  const nameCode = name.replace(/\s+/g, '').substring(0, 4).toUpperCase();
  return `BV-${nameCode}-${rand}-${timestamp}`;
}

// ============================================================
//  REGISTER PRODUCT
// ============================================================
function registerProduct() {
  const name = document.getElementById('prod-name').value.trim();
  const brand = document.getElementById('prod-brand').value.trim();
  const serial = document.getElementById('prod-serial').value.trim();

  if (!name || !brand) {
    showToast('Please enter Product Name and Manufacturer.');
    return;
  }

  // Generate unique product ID
  const productId = generateProductId(name, brand, serial);

  // Create product data
  const productData = {
    type: "PRODUCT_REGISTRATION",
    productId,
    name,
    manufacturer: brand,
    batchSerial: serial || "N/A",
    registeredAt: new Date().toLocaleString()
  };

  // Add new block to blockchain
  const previousBlock = blockchain[blockchain.length - 1];
  const newBlock = createBlock(blockchain.length, productData, previousBlock.hash);
  blockchain.push(newBlock);

  // Store in registry for quick lookup
  productRegistry[productId] = newBlock;

  // Update stats
  updateStats();

  // Show QR code
  showQRCode(productId);

  // Re-render ledger
  renderLedger();

  // Clear form
  document.getElementById('prod-name').value = '';
  document.getElementById('prod-brand').value = '';
  document.getElementById('prod-serial').value = '';

  showToast('Product registered on blockchain!');
}

// ============================================================
//  QR CODE GENERATION
// ============================================================
function showQRCode(productId) {
  const box = document.getElementById('qr-result-box');
  const display = document.getElementById('qrcode-display');
  const idText = document.getElementById('generated-id-text');

  // Clear previous QR
  display.innerHTML = '';

  // Generate QR using qrcodejs library
  new QRCode(display, {
    text: productId,
    width: 140,
    height: 140,
    colorDark: '#000000',
    colorLight: '#ffffff',
    correctLevel: QRCode.CorrectLevel.H
  });

  idText.textContent = productId;

  // Auto-fill the verify input for convenience
  document.getElementById('verify-input').value = productId;

  // Reset verify result boxes
  document.getElementById('verify-success').style.display = 'none';
  document.getElementById('verify-fail').style.display = 'none';

  box.style.display = 'block';
}

// ============================================================
//  VERIFY PRODUCT
// ============================================================
function verifyProduct() {
  const input = document.getElementById('verify-input').value.trim();

  verificationCount++;
  document.getElementById('stat-verifications').textContent = verificationCount;

  const successBox = document.getElementById('verify-success');
  const failBox = document.getElementById('verify-fail');

  if (!input) {
    showToast('Please enter a Product ID to verify.');
    return;
  }

  if (productRegistry[input]) {
    // FOUND on blockchain
    const block = productRegistry[input];
    const d = block.data;
    successBox.style.display = 'block';
    failBox.style.display = 'none';
    document.getElementById('verify-success-detail').innerHTML = `
      <div style="line-height: 2; font-size: 12px;">
        <div>Product: <span>${d.name}</span></div>
        <div>Manufacturer: <span>${d.manufacturer}</span></div>
        <div>Batch/Serial: <span>${d.batchSerial}</span></div>
        <div>Block #: <span>${block.index}</span></div>
        <div>Registered: <span style="font-family:var(--sans); font-size:11px;">${d.registeredAt}</span></div>
        <div>Block Hash: <span>${block.hash.substring(0, 20)}...</span></div>
      </div>
    `;
  } else {
    // NOT FOUND
    successBox.style.display = 'none';
    failBox.style.display = 'block';
  }
}

// ============================================================
//  RENDER LEDGER
// ============================================================
function renderLedger() {
  const list = document.getElementById('ledger-list');
  list.innerHTML = '';

  for (let i = 0; i < blockchain.length; i++) {
    const block = blockchain[i];
    const isGenesis = block.index === 0;
    const isLast = i === blockchain.length - 1;

    const card = document.createElement('div');
    card.className = 'block-card' + (isGenesis ? ' genesis' : '');

    const time = new Date(block.timestamp).toLocaleTimeString();
    const date = new Date(block.timestamp).toLocaleDateString();

    let nameHtml = '';
    if (isGenesis) {
      nameHtml = `<div class="block-name" style="color: var(--amber)">Genesis Block</div>`;
    } else {
      nameHtml = `<div class="block-name">${block.data.name}</div>
        <div style="font-size:11px; color: var(--text-muted); margin-top: 2px;">${block.data.manufacturer}</div>`;
    }

    card.innerHTML = `
      <div class="block-number ${isGenesis ? 'genesis-num' : ''}">#${block.index}</div>
      <div class="block-data">
        ${nameHtml}
        <div class="block-hash">Hash: <strong>${block.hash.substring(0, 20)}...</strong></div>
        <div class="block-hash" style="margin-top:2px;">Prev: ${block.previousHash.substring(0, 20)}...</div>
        ${!isGenesis ? `<div class="block-hash" style="margin-top:2px; color: var(--blue)">ID: ${block.data.productId}</div>` : ''}
      </div>
      <div class="block-meta">
        <div style="font-size: 12px; font-weight:500; color: ${isGenesis ? 'var(--amber)' : 'var(--green)'}">
          ${isGenesis ? 'GENESIS' : 'VALID'}
        </div>
        <span class="ts">${time}<br/>${date}</span>
      </div>
    `;

    list.appendChild(card);

    // Add chain connector between blocks (not after last)
    if (!isLast) {
      const conn = document.createElement('div');
      conn.className = 'chain-connector';
      conn.innerHTML = `<div class="chain-line"></div><span>linked</span><div class="chain-line"></div>`;
      list.appendChild(conn);
    }
  }
}

// ============================================================
//  STATS UPDATE
// ============================================================
function updateStats() {
  const productCount = blockchain.length - 1; // exclude genesis
  document.getElementById('stat-blocks').textContent = blockchain.length;
  document.getElementById('stat-products').textContent = productCount;
  document.getElementById('ledger-count').textContent = blockchain.length;
}

// ============================================================
//  TOAST
// ============================================================
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ============================================================
//  INIT
// ============================================================
renderLedger();
updateStats();

// Allow pressing Enter in verify input
document.getElementById('verify-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') verifyProduct();
});

/* ---------- DAILY AURA STOREFRONT ---------- */

// Firebase client config (public catalogue read-only)
const DAILY_AURA_FIREBASE_CONFIG = { apiKey:"AIzaSyCazQt-6AHNcaPqO_0_CABsBy3nM4hFTQc",authDomain:"daulyaura.firebaseapp.com",projectId:"daulyaura",storageBucket:"daulyaura.firebasestorage.app",messagingSenderId:"221836237448",appId:"1:221836237448:web:f2b088c70297458d439d3d" };
if(window.firebase&&!firebase.apps.length) firebase.initializeApp(DAILY_AURA_FIREBASE_CONFIG);



const GOOGLE_SHEET_CSV_URLS = [
  // Skincare
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJ3ViSbOPgAGdMbnkABr4Fx0wqIMUlgqY-3a0J07lRFT-luOj8UobAxIps3U9op8rpVdKGACKWqd_3/pub?gid=112838807&single=true&output=csv",

  // Fragrance
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJ3ViSbOPgAGdMbnkABr4Fx0wqIMUlgqY-3a0J07lRFT-luOj8UobAxIps3U9op8rpVdKGACKWqd_3/pub?gid=1370378453&single=true&output=csv",

  // Makeup
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJ3ViSbOPgAGdMbnkABr4Fx0wqIMUlgqY-3a0J07lRFT-luOj8UobAxIps3U9op8rpVdKGACKWqd_3/pub?gid=0&single=true&output=csv",

  // Haircare
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJ3ViSbOPgAGdMbnkABr4Fx0wqIMUlgqY-3a0J07lRFT-luOj8UobAxIps3U9op8rpVdKGACKWqd_3/pub?gid=1455715592&single=true&output=csv",

  // Personal Care
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJ3ViSbOPgAGdMbnkABr4Fx0wqIMUlgqY-3a0J07lRFT-luOj8UobAxIps3U9op8rpVdKGACKWqd_3/pub?gid=799270796&single=true&output=csv"
];

const WHATSAPP_NUMBER = "918094595136";

/* ---------- SAMPLE PRODUCTS ---------- */

const SAMPLE_PRODUCTS = [
  {id:"sample-1",name:"Pond's Super Light Gel Moisturizer",brand:"Pond's",category:"Skincare",subcategory:"Moisturizer",variant:"100 g",mrp:299,price:239,image:"https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-2",name:"Nivea Soft Cream",brand:"Nivea",category:"Skincare",subcategory:"Cream",variant:"200 ml",mrp:399,price:339,image:"https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-3",name:"L'Oreal Hyaluron Moisture Serum",brand:"L'Oreal",category:"Skincare",subcategory:"Serum",variant:"30 ml",mrp:799,price:599,image:"https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-4",name:"Himalaya Purifying Neem Face Wash",brand:"Himalaya",category:"Skincare",subcategory:"Face Wash",variant:"150 ml",mrp:160,price:130,image:"https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-5",name:"Colgate Strong Teeth Toothpaste",brand:"Colgate",category:"FMCG",subcategory:"Oral Care",variant:"200 g",mrp:150,price:129,image:"https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-6",name:"Lakme Matte Lipstick",brand:"Lakme",category:"Makeup",subcategory:"Lipstick",variant:"3.6 g",mrp:499,price:399,image:"https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-7",name:"Dove Nourishing Shampoo",brand:"Dove",category:"Haircare",subcategory:"Shampoo",variant:"340 ml",mrp:399,price:319,image:"https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",featured:true,active:true},
  {id:"sample-8",name:"Nivea Fresh Deodorant",brand:"Nivea",category:"Men's Grooming",subcategory:"Deodorant",variant:"150 ml",mrp:249,price:199,image:"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80",featured:true,active:true}
];

/* ---------- CATEGORIES ---------- */

const CATEGORY_META = [
  {name:"Makeup",icon:"💄"},
  {name:"Skincare",icon:"🧴"},
  {name:"Haircare",icon:"🌿"},
  {name:"Personal Care",icon:"🫧"},
  {name:"Fragrance",icon:"🌸"},
];

/* ---------- STATE ---------- */

let products = [];
let cart = [];

let currentQuery = "";
let selectedCategory = "All";
let selectedSubcategory = "All";
let stagedBrandFilters = new Set();

let activeBrandFilters = new Set();
let activeDiscounts = new Set();
let activeCategoryFilters = new Set();
let activeSubcategoryFilters = new Set();

let showNewArrivalsOnly = false;

let detailProduct = null;
let detailQty = 1;
let detailVariantIndex = 0;
const selectedVariants = new Map();

function productGroupKey(p) {
  return [p.name.toLowerCase(), p.brand.toLowerCase(), p.category.toLowerCase()].join("||");
}

function getSelectedVariantForGroup(group) {
  const selectedId = selectedVariants.get(group.groupKey);
  return group.rows.find(v => String(v.id) === String(selectedId)) || group.base;
}

const $ = id => document.getElementById(id);

const money = value =>
  "₹" + Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0
  });

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function discountOf(p) {
  return p.mrp > p.price
    ? Math.round((p.mrp - p.price) * 100 / p.mrp)
    : 0;
}

/* ---------- PRODUCT NORMALIZATION ---------- */

function normalizeProduct(raw, index) {
  const data = {};

  Object.keys(raw).forEach(key => {
    data[key.trim().toLowerCase()] = raw[key];
  });

  const get = (...keys) => {
    for (const key of keys) {
      const value = data[key.toLowerCase()];
      if (value !== undefined && value !== "") return value;
    }
    return "";
  };

  const yes = value =>
    ["yes", "true", "1", "y"].includes(
      String(value || "").trim().toLowerCase()
    );

  return {
    id: String(get("ProductID", "id") || index + 1),

    name: String(get("ProductName", "name") || "Product"),

    brand: String(get("Brand", "brand") || "Other"),

    category: String(get("Category", "category") || "Other"),

    subcategory: String(get("Subcategory", "subcategory") || ""),

    variant: String(
      get("VariantValues", "variant", "VariantName") || ""
    ),

    mrp: Number(get("MRP", "mrp")) || 0,

    price: Number(get("SellingPrice", "price")) || 0,

    image: String(get("ImageURL", "image") || ""),

    featured: yes(get("Featured")) || yes(get("Bestseller")),

    newArrival: yes(get("NewArrival", "New Arrival", "New Arrivals")),
    clearingOut: yes(get("ClearingOut", "Clearing Out", "ClearanceSale")),

    active: true
  };
}

/* ---------- CSV LOADER ---------- */

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];

    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;

      row.push(cell);

      if (row.some(v => v.trim() !== "")) {
        rows.push(row);
      }

      row = [];
      cell = "";
    } else {
      cell += c;
    }
  }

  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }

  if (!rows.length) return [];

  const headers = rows.shift().map(h => h.trim());

  return rows.map(r =>
    Object.fromEntries(
      headers.map((h, i) => [h, (r[i] || "").trim()])
    )
  );
}

async function loadGoogleSheetProducts() {
  let firebaseMessage = "Firebase was not initialized.";
  try {
    if (window.firebase && firebase.apps.length) {
      const snapshot = await Promise.race([firebase.firestore().collection("publicCatalog").doc("items").collection("products").get(),new Promise((_,reject)=>setTimeout(()=>reject(new Error("Firebase catalogue request timed out after 12 seconds")),12000))]);
      const rows = [];
      snapshot.docs.forEach(doc => {
        const p = doc.data() || {};
        if (p.status && p.status !== "Published") return;
        const variants = Array.isArray(p.variants) && p.variants.length ? p.variants : [{label:p.size||p.variant||"",mrp:p.mrp||0,sale:p.sale||p.price||0,image:p.image||""}];
        variants.forEach((v,i) => rows.push({id:String(p.id||doc.id)+(variants.length>1?"-"+i:""),name:p.name||"Product",brand:p.brand||"Other",category:p.category||"Other",subcategory:p.subcategory||"",variant:v.label||v.size||p.size||"",mrp:Number(v.mrp??p.mrp??0),price:Number(v.sale??v.price??p.sale??0),image:v.image||p.image||"",featured:!!p.featured,newArrival:!!p.newArrival,clearingOut:!!p.clearingOut,active:true}));
      });
      if(rows.length){
        products=rows;
        window.DAILY_AURA_CATALOG_STATUS="Firebase connected · "+rows.length+" product/variant rows loaded.";
        console.info(window.DAILY_AURA_CATALOG_STATUS);
        return;
      }
      firebaseMessage="Firebase query succeeded but returned "+snapshot.size+" published document(s) and 0 usable product/variant rows.";
    } else {
      firebaseMessage="Firebase SDK or app initialization is missing.";
    }
  } catch(error) {
    firebaseMessage="Firebase read failed: "+(error?.code||error?.message||String(error));
    console.error(firebaseMessage,error);
  }
  try {
    const results=await Promise.allSettled(GOOGLE_SHEET_CSV_URLS.map(async url=>{const res=await fetch(url,{cache:"no-store"});if(!res.ok)throw new Error("Sheet request failed: "+res.status);return parseCSV(await res.text()).map(normalizeProduct).filter(p=>p.active);}));
    let all=[];results.forEach((r,i)=>{if(r.status==="fulfilled")all=all.concat(r.value);else console.warn("Failed Google Sheet:",i+1,r.reason);});
    if(all.length){
      products=all;
      window.DAILY_AURA_CATALOG_STATUS="Firebase issue · "+firebaseMessage+" · Sheets fallback loaded "+all.length+" products.";
    } else {
      products=SAMPLE_PRODUCTS.map(normalizeProduct);
      window.DAILY_AURA_CATALOG_STATUS="Firebase issue · "+firebaseMessage+" · Sheets fallback empty; sample catalogue shown.";
    }
  } catch(error){
    console.error("Product loading error:",error);
    products=SAMPLE_PRODUCTS.map(normalizeProduct);
    window.DAILY_AURA_CATALOG_STATUS="Firebase issue · "+firebaseMessage+" · sample catalogue shown.";
  }
  console.warn(window.DAILY_AURA_CATALOG_STATUS);
}
/* ---------- PRODUCT IMAGES ---------- */

function productImage(p) {
  return p.image
    ? `<img class="product-image"
        src="${safeText(p.image)}"
        alt="${safeText(p.name)}"
        loading="lazy"
        onerror="this.style.display='none';this.nextElementSibling?.classList.remove('hidden')">`
    : "";
}

/* ---------- GROUP PRODUCT VARIANTS ---------- */

function groupProducts(rows) {
  const map = new Map();

  rows.forEach(p => {
    const key = productGroupKey(p);

    if (!map.has(key)) {
      map.set(key, {
        groupKey: key,
        name: p.name,
        brand: p.brand,
        category: p.category,
        subcategory: p.subcategory,
        image: p.image,
        featured: p.featured,
        newArrival: p.newArrival,
        rows: []
      });
    }

    const g = map.get(key);

    g.rows.push(p);

    if (!g.image && p.image) {
      g.image = p.image;
    }

    if (p.featured) {
      g.featured = true;
    }

    if (p.newArrival) {
      g.newArrival = true;
    }
  });

  return [...map.values()].map(g => {
    g.rows.sort((a, b) => a.price - b.price);

    g.base = g.rows[0];
    const selectedId = selectedVariants.get(g.groupKey);
    g.base = g.rows.find(v => String(v.id) === String(selectedId)) || g.base;
    g.price = g.base.price;
    g.mrp = g.base.mrp;
    g.variant = g.base.variant;
    g.id = g.base.id;

    return g;
  });
}

/* ---------- PRODUCT CARD ---------- */
function getCartQuantity(productId) {
  const item = cart.find(
    x => String(x.id) === String(productId)
  );

  return item ? item.qty : 0;
}

function updateCardQuantityUI(card, productId) {
  const qty = getCartQuantity(productId);
  const actions = card.querySelector(".card-actions");
  const detailsButton = card.querySelector(".details-button");

  if (!actions) return;

  actions.innerHTML = `
    ${
      qty > 0
        ? `
          <div class="card-quantity-control">
            <button
              class="card-qty-btn"
              data-card-dec="${safeText(productId)}"
            >−</button>

            <span class="card-qty-value">${qty}</span>

            <button
              class="card-qty-btn"
              data-card-inc="${safeText(productId)}"
            >+</button>
          </div>
        `
        : `
          <button
            class="add-button"
            data-add="${safeText(productId)}"
          >
            + Add to cart
          </button>
        `
    }

    <button
      class="details-button"
      data-details="${safeText(productId)}"
    >
      Details
    </button>
  `;
}
function productCard(g) {
  const p = getSelectedVariantForGroup(g);
  const d = discountOf(p);
  const hasVariants = g.rows.length > 1;
  return `
    <article class="product-card premium-product-card">
      <div class="product-image-wrap premium-product-image-wrap">
        ${d ? `<span class="badge premium-discount-badge">${d}% OFF</span>` : ""}
        ${productImage(g)}
        <span class="product-placeholder ${g.image ? "hidden" : ""}">🧴</span>
      </div>
      <div class="product-info premium-product-info">
        <div class="product-brand premium-product-brand">${safeText(g.brand)}</div>
        <div class="product-name premium-product-name">${safeText(g.name)}</div>
        ${hasVariants ? `
          <label class="card-variant-label premium-variant-label">
            <span>Available sizes</span>
            <select class="card-variant-select" data-group-key="${safeText(g.groupKey)}">
              ${g.rows.map(v => `<option value="${safeText(v.id)}" data-price="${v.price}" data-mrp="${v.mrp}" data-variant="${safeText(v.variant)}" ${v.id === p.id ? "selected" : ""}>${safeText(v.variant)} · ${money(v.price)}</option>`).join("")}
            </select>
          </label>
        ` : `<p class="product-variant premium-product-variant">${safeText(p.variant || p.subcategory || "")}</p>`}
        <div class="price-line premium-price-line">
          <span class="price" data-card-price>${money(p.price)}</span>
          <span class="mrp" data-card-mrp>${p.mrp > p.price ? money(p.mrp) : ""}</span>
          <span class="discount" data-card-discount-text>${d ? `${d}% OFF` : ""}</span>
        </div>
        <div class="card-actions premium-card-actions">
          ${getCartQuantity(p.id) > 0 ? `
            <div class="card-quantity-control">
              <button class="card-qty-btn" data-card-dec="${safeText(p.id)}" aria-label="Decrease quantity">−</button>
              <span class="card-qty-value">${getCartQuantity(p.id)}</span>
              <button class="card-qty-btn" data-card-inc="${safeText(p.id)}" aria-label="Increase quantity">+</button>
            </div>
          ` : `<button class="add-button premium-add-button" data-add="${safeText(p.id)}">＋ Add to cart</button>`}
          <button class="details-button premium-details-button" data-details="${safeText(p.id)}">View</button>
        </div>
      </div>
    </article>
  `;
}

/* ---------- HOMEPAGE CATEGORIES ---------- */

function categoryIconFor(name){const meta=CATEGORY_META.find(c=>c.name.toLowerCase()===String(name).toLowerCase());if(meta)return meta.icon;const n=String(name).toLowerCase();if(n.includes("baby"))return "👶";if(n.includes("oral"))return "🦷";if(n.includes("men"))return "🧔";if(n.includes("home"))return "🏠";if(n.includes("food"))return "🍪";return "🛍️";}
function renderCategories(){const cats=[...new Set(products.filter(p=>p.active).map(p=>p.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));const tile=name=>`<button class="category-tile" data-category="${safeText(name)}"><span class="category-icon">${categoryIconFor(name)}</span><strong>${safeText(name)}</strong></button>`;$("categoryTiles").innerHTML=cats.slice(0,5).map(tile).join("")||CATEGORY_META.map(c=>tile(c.name)).join("");const all=$("allCategoryTiles");if(all)all.innerHTML=cats.map(tile).join("")||CATEGORY_META.map(c=>tile(c.name)).join("");}
/* ---------- HOMEPAGE BESTSELLERS ---------- */

function getBestsellerGroups() {
  const active = products.filter(p => p.active);
  const selected = active.some(p => p.featured)
    ? active.filter(p => p.featured)
    : active;
  return groupProducts(selected);
}

function renderHomeProducts() {
  if (!$("homeProductGrid")) return;
  const featured = getBestsellerGroups().slice(0, 8);
  const viewAllCard = `
    <button class="bestseller-view-all-card" type="button" data-view-all-bestsellers>
      <span class="bestseller-view-all-icon">→</span>
      <strong>View all</strong>
      <small>See all bestsellers</small>
    </button>
  `;

  $("homeProductGrid").innerHTML =
    featured.map(productCard).join("") + viewAllCard;
}

function renderAllBestsellers() {
  const all = getBestsellerGroups();
  const grid = $("bestsellersAllGrid");
  if (!grid) return;
  grid.innerHTML = all.map(productCard).join("") || emptyMessageHTML();
  $("bestsellersMeta").textContent = `${all.length} bestseller${all.length === 1 ? "" : "s"}`;
}

function renderClearanceSale(){const rows=products.filter(p=>p.active&&p.clearingOut);const groups=groupProducts(rows).slice(0,8);const grid=$("clearanceGrid");if(grid)grid.innerHTML=groups.map(productCard).join("")||`<div class="muted clearance-empty">Clearance Sale products will appear here when marked <strong>Clearing Out</strong> in Product Manager.</div>`;}

/* ---------- HOMEPAGE NEW ARRIVALS ---------- */

function renderNewArrivals() {
  const arrivals = products.filter(p => p.active && p.newArrival);

  const grouped = groupProducts(arrivals).slice(0, 8);

  const grid = $("newArrivalsGrid");

  if (!grid) return;

  grid.innerHTML = grouped.map(productCard).join("") ||
    `<div class="muted">New arrivals will appear here when marked in your Google Sheet.</div>`;
}

/* ---------- PAGE NAVIGATION ---------- */

function showPage(page){$("homePage").classList.toggle("active-page",page==="home");$("resultsPage").classList.toggle("active-page",page==="results");$("bestsellersPage")?.classList.toggle("active-page",page==="bestsellers");$("categoriesPage")?.classList.toggle("active-page",page==="categories");window.scrollTo({top:0,behavior:"smooth"});}

/* ---------- SEARCH ---------- */

function hideSearchSuggestions(){const box=$("searchSuggestions");if(box)box.classList.add("hidden");}

function renderSearchSuggestions(rawQuery){
  const box=$("searchSuggestions");
  if(!box)return;
  const q=normalizeSearchText(rawQuery);
  if(!q){box.classList.add("hidden");box.innerHTML="";return;}
  const active=products.filter(p=>p.active);
  const matches=active.filter(p=>searchTermsMatch(q,normalizeSearchText([p.id,p.name,p.brand,p.category,p.subcategory,p.variant,p.productType,p.tags].join(" "))));
  const seen=new Set();
  const productRows=matches.slice(0,5).filter(p=>{const key=productGroupKey(p);if(seen.has(key))return false;seen.add(key);return true;});
  const brands=[...new Set(active.map(p=>p.brand).filter(Boolean))].filter(b=>searchTermsMatch(q,normalizeSearchText(b))).slice(0,3);
  const cats=[...new Set(active.map(p=>p.category).filter(Boolean))].filter(c=>searchTermsMatch(q,normalizeSearchText(c))).slice(0,3);
  let rows="";
  productRows.forEach(p=>rows+='<button type="button" class="search-suggestion" role="option" data-suggest-type="product" data-suggest-value="'+safeText(p.name)+'"><span class="suggestion-icon">⌕</span><span class="suggestion-main"><strong>'+safeText(p.name)+'</strong><small>'+safeText([p.brand,p.variant,p.category].filter(Boolean).join(" · "))+'</small></span><span class="suggestion-kind">Product</span></button>');
  brands.forEach(b=>rows+='<button type="button" class="search-suggestion" role="option" data-suggest-type="brand" data-suggest-value="'+safeText(b)+'"><span class="suggestion-icon">🏷</span><span class="suggestion-main"><strong>'+safeText(b)+'</strong></span><span class="suggestion-kind">Brand</span></button>');
  cats.forEach(c=>rows+='<button type="button" class="search-suggestion" role="option" data-suggest-type="category" data-suggest-value="'+safeText(c)+'"><span class="suggestion-icon">▦</span><span class="suggestion-main"><strong>'+safeText(c)+'</strong></span><span class="suggestion-kind">Category</span></button>');
  if(!rows)rows='<div class="suggestion-empty">No suggestions yet. Press Enter to search.</div>';
  box.innerHTML=rows;box.classList.remove("hidden");
  box.querySelectorAll(".search-suggestion").forEach(btn=>btn.addEventListener("click",()=>{
    const value=btn.dataset.suggestValue;hideSearchSuggestions();searchProducts(value);$("searchInput").value=value;
  }));
}

function searchProducts(query) {
  currentQuery = query.trim();
  selectedSubcategory = "All";

  selectedCategory = "All";
document.querySelectorAll(".nav-category").forEach(button => {
  button.classList.toggle(
    "active",
    button.dataset.category === "All"
  );
});
  activeBrandFilters.clear();
  activeDiscounts.clear();
  activeCategoryFilters.clear();
  activeSubcategoryFilters.clear();

  showNewArrivalsOnly = false;

  document.querySelectorAll(
    ".discount-filter"
  ).forEach(cb => cb.checked = false);

  renderResults();
  showPage("results");
}

/* ---------- FILTERING ---------- */

/* ---------- SMART SEARCH ---------- */

function normalizeSearchText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SEARCH_SYNONYM_GROUPS = [
  ["face wash", "facewash", "cleanser", "cleansing"],
  ["moisturizer", "moisturiser", "moisturizing cream", "hydrating cream"],
  ["sunscreen", "sun screen", "sunblock", "spf"],
  ["lipstick", "lip color", "lipcolour", "lip colour"],
  ["eyeliner", "eye liner", "kajal"],
  ["deodorant", "deo", "body spray"],
  ["shampoo", "hair wash"],
  ["conditioner", "hair conditioner"],
  ["body wash", "shower gel"],
  ["toothpaste", "dental paste"],
  ["washing powder", "detergent", "laundry detergent"],
  ["sanitary pad", "pads", "menstrual pad"],
  ["perfume", "fragrance", "scent"],
  ["compact", "face powder", "powder"],
  ["foundation", "base makeup"],
  ["mascara", "lash"],
  ["hand wash", "liquid soap"]
];

function searchTermsMatch(query, searchableText) {
  const q = normalizeSearchText(query);
  if (!q) return true;
  if (searchableText.includes(q)) return true;
  const terms = q.split(" ").filter(Boolean);
  return terms.every(term => {
    if (searchableText.split(" ").some(word => word.startsWith(term))) return true;
    const group = SEARCH_SYNONYM_GROUPS.find(list => list.some(alias => normalizeSearchText(alias) === term || normalizeSearchText(alias).includes(term)));
    return group ? group.some(alias => searchableText.includes(normalizeSearchText(alias))) : false;
  });
}

/* ---------- FILTERING ---------- */

function getFilteredProducts() {
  let list = products.filter(p => p.active);

  if (currentQuery) {
    list = list.filter(p => searchTermsMatch(currentQuery, normalizeSearchText([
      p.id, p.name, p.brand, p.category, p.subcategory, p.variant,
      p.productType, p.tags
    ].join(" "))));
  }

  if (selectedCategory !== "All" && selectedCategory !== "Offers") {
    list = list.filter(p => p.category.toLowerCase() === selectedCategory.toLowerCase());
  }
  if (selectedCategory === "Offers") list = list.filter(p => discountOf(p) > 0);
  if (showNewArrivalsOnly) list = list.filter(p => p.newArrival);
  if (activeBrandFilters.size) list = list.filter(p => activeBrandFilters.has(p.brand));
  if (activeCategoryFilters.size) list = list.filter(p => activeCategoryFilters.has(p.category));
  if (activeSubcategoryFilters.size) list = list.filter(p => activeSubcategoryFilters.has(p.subcategory));
  if (activeDiscounts.size) {
    const minimum = Math.max(...activeDiscounts);
    list = list.filter(p => discountOf(p) >= minimum);
  }

  const sort = $("sortSelect")?.value || "popular";
  if (selectedSubcategory !== "All") list = list.filter(p => p.subcategory === selectedSubcategory);
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (sort === "name-asc" || sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "name-desc") list.sort((a, b) => b.name.localeCompare(a.name));
  else if (sort === "discount-desc" || (sort === "popular" && selectedCategory === "Offers")) list.sort((a, b) => discountOf(b) - discountOf(a));

  return groupProducts(list);
}

/* ---------- RESULTS PAGE ---------- */



function renderResults() {
  const list = getFilteredProducts();

  let title;

  if (showNewArrivalsOnly) {
    title = "New Arrivals";
  } else if (currentQuery) {
    title = `Results for “${currentQuery}”`;
  } else if (selectedCategory === "All") {
    title = "All products";
  } else {
    title = selectedCategory;
  }

  $("resultsTitle").textContent = title;

  $("resultsMeta").textContent =
    `${list.length} product${list.length === 1 ? "" : "s"} found`;

  $("resultCount").textContent =
    `${list.length} products`;

  $("resultsGrid").innerHTML =
    list.map(productCard).join("");

  $("emptyResults").classList.toggle(
    "hidden",
    list.length > 0
  );

  renderFilterOptions();
  renderCategorySubchips();
  updateBrandFilterBadge();
}

function getCurrentCategoryProducts() {
  let base = products.filter(p => p.active);
  if (selectedCategory !== "All" && selectedCategory !== "Offers") base = base.filter(p => p.category.toLowerCase() === selectedCategory.toLowerCase());
  if (selectedCategory === "Offers") base = base.filter(p => discountOf(p) > 0);
  if (currentQuery) {
    base = base.filter(p => searchTermsMatch(currentQuery, normalizeSearchText([p.id,p.name,p.brand,p.category,p.subcategory,p.variant,p.productType,p.tags].join(" "))));
  }
  return base;
}

function renderCategorySubchips() {
  const container = $("categorySubchips");
  if (!container) return;
  const inCategory = getCurrentCategoryProducts();
  const subs = [...new Set(inCategory.map(p => p.subcategory).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const chips = [{name: selectedCategory === "All" ? "All Products" : `All ${selectedCategory}`, value:"All"}, ...subs.map(s=>({name:s,value:s}))];
  container.innerHTML = chips.map(chip => `<button type="button" class="subcategory-chip ${selectedSubcategory === chip.value ? "active" : ""}" data-subcategory="${safeText(chip.value)}">${safeText(chip.name)}</button>`).join("");
  container.classList.toggle("hidden", selectedCategory === "All" && !currentQuery);
}

function brandsForCurrentView() {
  return [...new Set(getCurrentCategoryProducts().filter(p => selectedSubcategory === "All" || p.subcategory === selectedSubcategory).map(p => p.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
}

function renderBrandFilterChoices(search="") {
  const target = $("brandFilterChoices");
  if (!target) return;
  const brands = brandsForCurrentView().filter(b => b.toLowerCase().includes(search.toLowerCase()));
  target.innerHTML = brands.length ? brands.map(b => `<label class="brand-choice"><input type="checkbox" value="${safeText(b)}" ${stagedBrandFilters.has(b) ? "checked" : ""}><span>${safeText(b)}</span></label>`).join("") : `<p class="muted">No brands match your search.</p>`;
}

function updateBrandFilterBadge() {
  const badge = $("brandFilterBadge");
  if (!badge) return;
  const total = activeBrandFilters.size + activeCategoryFilters.size + activeSubcategoryFilters.size + activeDiscounts.size;
  badge.textContent = total;
  badge.classList.toggle("hidden", total === 0);
}

function openBrandFilters() {
  stagedBrandFilters = new Set(activeBrandFilters);
  $("brandSearchInput").value = "";
  renderBrandFilterChoices();
  $("brandFilterModal").classList.remove("hidden");
}
function closeBrandFilters() { $("brandFilterModal").classList.add("hidden"); }

/* ---------- FILTER OPTIONS ---------- */

function renderFilterOptions() {
  const brands = brandsForCurrentView();

  const categories = [
    ...new Set(products.map(p => p.category).filter(Boolean))
  ].sort();

  /* Brand filters */
  $("brandFilters").innerHTML = brands.map(b => {
    const count = products.filter(p => p.active && p.brand === b).length;
    return `
    <label class="filter-option-row">
      <input type="checkbox" class="brand-filter" value="${safeText(b)}" ${activeBrandFilters.has(b) ? "checked" : ""}>
      <span>${safeText(b)}</span><small>${count}</small>
    </label>`;
  }).join("");

  /* Category filters */
  $("categoryFilters").innerHTML = categories.map(c => {
    const count = products.filter(p => p.active && p.category === c).length;
    return `
    <label class="filter-option-row">
      <input type="checkbox" class="category-filter" value="${safeText(c)}" ${activeCategoryFilters.has(c) ? "checked" : ""}>
      <span>${safeText(c)}</span><small>${count}</small>
    </label>`;
  }).join("");

  /* Subcategory filters */
  const subcategorySource = products.filter(p => {
    if (!p.subcategory) return false;

    if (
      selectedCategory !== "All" &&
      selectedCategory !== "Offers"
    ) {
      return p.category.toLowerCase() ===
        selectedCategory.toLowerCase();
    }

    if (activeCategoryFilters.size) {
      return activeCategoryFilters.has(p.category);
    }

    return true;
  });

  const subcategories = [
    ...new Set(
      subcategorySource.map(p => p.subcategory).filter(Boolean)
    )
  ].sort();

  const subcategoryContainer = $("subcategoryFilters");

  if (subcategoryContainer) {
    subcategoryContainer.innerHTML = subcategories.map(s => {
      const count = products.filter(p => p.active && p.subcategory === s).length;
      return `
      <label class="filter-option-row">
        <input type="checkbox" class="subcategory-filter" value="${safeText(s)}" ${activeSubcategoryFilters.has(s) ? "checked" : ""}>
        <span>${safeText(s)}</span><small>${count}</small>
      </label>`;
    }).join("");
  }
  }

/* ---------- EMPTY STATE ---------- */

function emptyMessageHTML() {
  return `
    <div class="empty-state">
      <span>⌕</span>
      <h3>No products yet</h3>
      <p>Products will appear here after your Google Sheet is connected.</p>
    </div>
  `;
}

/* ---------- CART ---------- */

function addToCart(id, variantOverride, quantity = 1) {
  const p = products.find(
    x => String(x.id) === String(id)
  );

  if (!p) return;

  const variant = variantOverride || p.variant || "";

  const key = `${p.id}__${variant}`;

  const existing = cart.find(x => x.key === key);

 if (existing) {
  existing.qty += quantity;
} else {
    cart.push({
      key,
      id: p.id,
      name: p.name,
      brand: p.brand,
      variant,
      image: p.image,
      price: p.price,
      mrp: p.mrp,
      qty: quantity
    });
  }

  saveCart();
  renderCart();

  renderClearanceSale();
      if ($("resultsPage").classList.contains("active-page")) {
    renderResults();
  }

  showToast(`${p.name} added to cart`);
}

function saveCart() {
  try {
    localStorage.setItem(
      "dailyaura_cart",
      JSON.stringify(cart)
    );
  } catch (e) {
    console.warn("Cart could not be saved", e);
  }
}

function loadCart() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("dailyaura_cart") || "[]"
    );

    if (Array.isArray(saved)) {
      cart = saved;
    }
  } catch {
    cart = [];
  }
}

function cartTotal() {
  return cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
}

function cartMrpTotal() {
  return cart.reduce(
    (sum, item) => sum + Math.max(item.mrp || item.price, item.price) * item.qty,
    0
  );
}

function cartSavings() {
  return Math.max(0, cartMrpTotal() - cartTotal());
}

function cartDiscountPercent() {
  const mrpTotal = cartMrpTotal();
  return mrpTotal > 0 ? Math.round((cartSavings() / mrpTotal) * 100) : 0;
}

function renderCart() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = cartTotal();
  const totalMrp = cartMrpTotal();
  const savings = cartSavings();
  const discountPercent = cartDiscountPercent();

  $("cartCount").textContent = count;
  $("drawerCartCount").textContent = count ? `(${count})` : "";
  $("cartSubtotal").textContent = money(subtotal);
  $("cartTotalMrp").textContent = money(totalMrp);
  $("cartSavings").textContent = money(savings);
  $("cartDiscountPercent").textContent = `${discountPercent}% OFF`;
  $("cartOrderTotal").textContent = money(subtotal);

  if (!cart.length) {
    $("cartItems").innerHTML = `
      <div class="empty-state">
        <span>🛒</span>
        <h3>Your cart is empty</h3>
        <p>Add something you love.</p><button type="button" class="primary-button cart-empty-browse" id="emptyCartBrowse">Browse products</button>
      </div>
    `;
  } else {
    $("cartItems").innerHTML = cart.map(item => {
      const mrp = Math.max(item.mrp || item.price, item.price);
      const unitDiscount = mrp > 0 ? Math.round(((mrp - item.price) / mrp) * 100) : 0;
      return `
      <div class="cart-item">
        <div class="cart-item-image">
          ${item.image
            ? `<img src="${safeText(item.image)}" alt="${safeText(item.name)}" onerror="this.remove()">`
            : "🧴"}
        </div>
        <div class="cart-item-info">
          <strong>${safeText(item.name)}</strong>
          <small>${safeText(item.variant || "")}</small>
          <div class="cart-item-price-line">
            <span class="cart-item-price">${money(item.price)}</span>
            ${mrp > item.price ? `<span class="cart-item-mrp">${money(mrp)}</span><span class="cart-item-discount">${unitDiscount}% off</span>` : ""}
          </div>
        </div>
        <div class="cart-item-actions">
          <div class="quantity-controls">
            <button data-cart-dec="${safeText(item.key)}" aria-label="Decrease quantity">−</button>
            <span>${item.qty}</span>
            <button data-cart-inc="${safeText(item.key)}" aria-label="Increase quantity">+</button>
          </div>
          <button class="remove-item" data-cart-remove="${safeText(item.key)}" aria-label="Remove ${safeText(item.name)} from cart" title="Remove item from cart"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg></button>
        </div>
      </div>`;
    }).join("");
  }
}

/* ---------- CART DRAWER ---------- */

function openCart() {
  renderCart();

  $("overlay").classList.remove("hidden");

  $("cartDrawer").classList.add("open");

  $("cartDrawer").setAttribute("aria-hidden", "false");
}

function closeCart() {
  $("cartDrawer").classList.remove("open");

  $("cartDrawer").setAttribute("aria-hidden", "true");

  $("overlay").classList.add("hidden");
}

/* ---------- CHECKOUT ---------- */

function openCheckout() {
  if (!cart.length) {
    showToast("Your cart is empty");
    return;
  }

  closeCart();

  renderCheckoutSummary();

  $("checkoutModal").classList.remove("hidden");
}

function renderCheckoutSummary() {
  const itemCount = cart.reduce((total, item) => total + item.qty, 0);
  $("checkoutSummary").innerHTML =
    `<div class="checkout-summary-heading"><strong>Order review</strong><span>${itemCount} item${itemCount === 1 ? "" : "s"}</span></div>` +
    cart.map(i => `
      <div class="summary-row">
        <span>
          ${safeText(i.name)}
          ${i.variant ? `(${safeText(i.variant)})` : ""}
          × ${i.qty}
        </span>

        <strong>${money(i.price * i.qty)}</strong>
      </div>
    `).join("") +
    `
      <div class="summary-row">
        <span>Total MRP</span>
        <strong>${money(cartMrpTotal())}</strong>
      </div>
      <div class="summary-row summary-savings">
        <span>Saving on MRP</span>
        <strong>${money(cartSavings())}</strong>
      </div>
      <div class="summary-row">
        <span>Total discount</span>
        <strong>${cartDiscountPercent()}% OFF</strong>
      </div>
      <div class="summary-row summary-total">
        <span>Order total</span>
        <strong>${money(cartTotal())}</strong>
      </div>
    `;
}

function whatsappCheckout(formData) {
  const items = cart.map(i =>
    `• ${i.name}${i.variant ? ` — ${i.variant}` : ""} × ${i.qty} = ${money(i.price * i.qty)}`
  ).join("\n");

  const text = `
🛍️ *DAILYAURA ORDER REQUEST*

Hello DailyAura! I would like to place this order:

${items}

━━━━━━━━━━━━━━
*Total MRP:* ${money(cartMrpTotal())}
*Savings:* ${money(cartSavings())}
*Order Total:* ${money(cartTotal())}
━━━━━━━━━━━━━━

👤 *Customer Details*
Name: ${formData.name}
Mobile: ${formData.phone}
Address: ${formData.address}
City/Town: ${formData.city}
PIN Code: ${formData.pin}

Please confirm product availability, delivery charges (if any), and estimated delivery time. Thank you!
`;

  const url =
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  window.open(url, "_blank", "noopener,noreferrer");

  saveCart();
  renderCart();

  $("checkoutModal").classList.add("hidden");

  showToast(
    "WhatsApp opened. Your cart is saved until you clear it."
  );
}

/* ---------- PRODUCT DETAILS ---------- */

function openProductDetails(id) {
  detailProduct = products.find(
    p => String(p.id) === String(id)
  );

  if (!detailProduct) return;

  detailQty = 1;

  const group = groupProducts(
    products.filter(
      x =>
        x.name === detailProduct.name &&
        x.brand === detailProduct.brand &&
        x.category === detailProduct.category
    )
  )[0];

  const variants = group?.rows || [detailProduct];

  const selectedIndex = variants.findIndex(
    v => String(v.id) === String(id)
  );

  detailVariantIndex = selectedIndex >= 0
    ? selectedIndex
    : 0;

  renderProductDetail();

  $("productModal").classList.remove("hidden");
}
function renderProductDetail() {
  const p = detailProduct;

  const group = groupProducts(
    products.filter(
      x =>
        x.name === p.name &&
        x.brand === p.brand &&
        x.category === p.category
    )
  )[0];

  const variants = group?.rows || [p];

  const selected =
    variants[detailVariantIndex] || variants[0];

  const d = discountOf(selected);

  const content = $("productDetailContent");

  content.innerHTML = `
    <div class="product-detail">

      <div class="detail-image">
        ${selected.image
          ? `<img src="${safeText(selected.image)}"
              alt="${safeText(selected.name)}"
              onerror="this.remove()">`
          : "🧴"}
      </div>

      <div class="detail-content">

        <p class="product-brand">
          ${safeText(selected.brand)}
        </p>

        <h2 id="productModalTitle">
          ${safeText(selected.name)}
        </h2>

        <p class="muted">
          ${safeText(selected.subcategory || selected.category)}
        </p>

       <div class="price-line">
  <span class="price">${money(selected.price)}</span>

  ${selected.mrp > selected.price
    ? `
      <span class="mrp">${money(selected.mrp)}</span>
      <span class="discount">${d}% OFF</span>
    `
    : ""}
</div>

${selected.mrp > selected.price
  ? `
    <p class="detail-saving">
      🎉 You save ${money(selected.mrp - selected.price)} on this product
    </p>
  `
  : ""}

        ${variants.length > 1
          ? `
            <label>
              Size / Variant

              <select class="variant-select" id="detailVariant">
                ${variants.map((v, i) => `
                  <option value="${i}"
                    ${i === detailVariantIndex ? "selected" : ""}>
                    ${safeText(v.variant || "Variant")}
                    — ${money(v.price)}
                  </option>
                `).join("")}
              </select>
            </label>
          `
          : `
            <p class="product-variant">
              ${safeText(selected.variant || "")}
            </p>
          `}

        <div class="detail-quantity">
          <span>Quantity</span>

          <button id="detailQtyMinus">−</button>

          <strong id="detailQty">${detailQty}</strong>

          <button id="detailQtyPlus">+</button>
        </div>

        <button class="primary-button full-width"
          id="detailAddBtn">
          Add to cart · ${money(selected.price * detailQty)}
        </button>

        <p class="small-note">
          Easy ordering and confirmation through WhatsApp.
        </p>

      </div>
    </div>
  `;

  const variantEl = $("detailVariant");

  if (variantEl) {
    variantEl.onchange = () => {
      detailVariantIndex = Number(variantEl.value);
      renderProductDetail();
    };
  }

  $("detailQtyMinus").onclick = () => {
    detailQty = Math.max(1, detailQty - 1);
    renderProductDetail();
  };

  $("detailQtyPlus").onclick = () => {
    detailQty++;
    renderProductDetail();
  };

    $("detailAddBtn").onclick = () => {
    addToCart(
      selected.id,
      selected.variant,
      detailQty
    );

    $("productModal").classList.add("hidden");
  };
}

/* ---------- TOAST ---------- */

function showToast(message) {
  const t = $("toast");

  t.textContent = message;

  t.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(
    () => t.classList.remove("show"),
    2400
  );
}

/* ---------- CLEAR FILTERS ---------- */

function clearFilters() {
  activeBrandFilters.clear();
  selectedSubcategory = "All";
  activeDiscounts.clear();
  activeCategoryFilters.clear();
  activeSubcategoryFilters.clear();

  showNewArrivalsOnly = false;

  document.querySelectorAll(
    ".brand-filter, .category-filter, .subcategory-filter, .discount-filter"
  ).forEach(c => c.checked = false);

  renderResults();
}

/* ---------- SELECT CATEGORY ---------- */

function selectCategory(category) {
  selectedCategory = category;
  selectedSubcategory = "All";

  currentQuery = "";

  activeBrandFilters.clear();
  activeDiscounts.clear();
  activeCategoryFilters.clear();
  activeSubcategoryFilters.clear();

  showNewArrivalsOnly = false;

  // Update active category in the navigation bar
  document.querySelectorAll(".nav-category").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.category === category
    );
  });

  renderResults();

  showPage("results");
}
/* ---------- VIEW ALL NEW ARRIVALS ---------- */

function viewAllNewArrivals() {
  currentQuery = "";

  selectedCategory = "All";
document.querySelectorAll(".nav-category").forEach(button => {
  button.classList.toggle(
    "active",
    button.dataset.category === "All"
  );
});
  activeBrandFilters.clear();
  activeDiscounts.clear();
  activeCategoryFilters.clear();
  activeSubcategoryFilters.clear();

  showNewArrivalsOnly = true;

  document.querySelectorAll(
    ".discount-filter"
  ).forEach(cb => cb.checked = false);

  renderResults();

  showPage("results");
}
/* ---------- EVENTS ---------- */

function bindEvents() {

  /* Search */
  const searchInput=$("searchInput");
  const suggestions=$("searchSuggestions");
  searchInput.addEventListener("input",()=>renderSearchSuggestions(searchInput.value));
  searchInput.addEventListener("focus",()=>renderSearchSuggestions(searchInput.value));
  searchInput.addEventListener("keydown",e=>{
    if(e.key==="Escape")hideSearchSuggestions();
    if(e.key==="ArrowDown"){
      const first=suggestions.querySelector(".search-suggestion");
      if(first){e.preventDefault();first.focus();}
    }
  });
  $("searchForm").addEventListener("submit",e=>{
    e.preventDefault();hideSearchSuggestions();searchProducts(searchInput.value);
  });
  document.addEventListener("click",e=>{if(!e.target.closest(".search-wrap"))hideSearchSuggestions();});

  /* Homepage category tiles */

  $("allCategoryTiles").addEventListener("click", e => {
    const b = e.target.closest("[data-category]");
    if (b) selectCategory(b.dataset.category);
  });

  $("categoryTiles").addEventListener("click", e => {
    const b = e.target.closest("[data-category]");

    if (b) {
      selectCategory(b.dataset.category);
    }
  });

  /* Homepage hero and promotional calls-to-action */
  $("promoBrowse").onclick = () => selectCategory("All");

  /* Homepage buttons */
  $("viewAllCategories").onclick = () => { renderCategories(); showPage("categories"); };
  $("backCategoriesHome").onclick = () => showPage("home");


  /* New Arrivals section removed */

  /* Navigation and cart */
  $("backHomeBtn").onclick = () => showPage("home");

  $("openCartBtn").onclick = openCart;

  $("closeCartBtn").onclick = closeCart;

  $("continueShoppingBtn").onclick = closeCart;

  $("overlay").onclick = closeCart;

  $("checkoutBtn").onclick = openCheckout;

  /* Checkout modal */
  $("closeCheckoutBtn").onclick = () =>
    $("checkoutModal").classList.add("hidden");

  $("checkoutForm").addEventListener("submit", e => {
    e.preventDefault();

    whatsappCheckout(
      Object.fromEntries(new FormData(e.target).entries())
    );
  });

  /* Product modal */
  $("closeProductBtn").onclick = () =>
    $("productModal").classList.add("hidden");

  /* Category subcategory chips */
  $("categorySubchips").addEventListener("click", e => {
    const chip = e.target.closest("[data-subcategory]");
    if (!chip) return;
    selectedSubcategory = chip.dataset.subcategory;
    activeBrandFilters.clear();
    renderResults();
  });

  /* Category-scoped brand filter dialog */
  $("openBrandFilter").onclick = openBrandFilters;
  $("closeBrandFilter").onclick = closeBrandFilters;
  $("brandFilterModal").addEventListener("click", e => { if (e.target === $("brandFilterModal")) closeBrandFilters(); });
  $("brandSearchInput").addEventListener("input", e => renderBrandFilterChoices(e.target.value));
  $("brandFilterChoices").addEventListener("change", e => {
    const cb = e.target.closest("input[type=checkbox]");
    if (!cb) return;
    cb.checked ? stagedBrandFilters.add(cb.value) : stagedBrandFilters.delete(cb.value);
  });
  $("resetBrandFilter").onclick = () => { stagedBrandFilters.clear(); renderBrandFilterChoices($("brandSearchInput").value); };
  $("applyBrandFilter").onclick = () => { activeBrandFilters = new Set(stagedBrandFilters); closeBrandFilters(); renderResults(); };

  /* Sorting */
  $("sortSelect").onchange = renderResults;

  /* Clear filters */
  $("clearFiltersBtn").onclick = clearFilters;

  $("emptyResetBtn").onclick = clearFilters;

  /* Brand filters */
  $("brandFilters").addEventListener("change", e => {
    const c = e.target;

    if (!c.matches(".brand-filter")) return;

    c.checked
      ? activeBrandFilters.add(c.value)
      : activeBrandFilters.delete(c.value);

    renderResults();
  });

  /* Category filters */
  $("categoryFilters").addEventListener("change", e => {
    const c = e.target;

    if (!c.matches(".category-filter")) return;

    c.checked
      ? activeCategoryFilters.add(c.value)
      : activeCategoryFilters.delete(c.value);

    /* Reset subcategory selections when categories change */
    activeSubcategoryFilters.clear();

    renderResults();
  });

  /* Subcategory filters */
  const subcategoryContainer = $("subcategoryFilters");

  if (subcategoryContainer) {
    subcategoryContainer.addEventListener("change", e => {
      const c = e.target;

      if (!c.matches(".subcategory-filter")) return;

      c.checked
        ? activeSubcategoryFilters.add(c.value)
        : activeSubcategoryFilters.delete(c.value);

      renderResults();
    });
  }

  /* Discount filters */
  document.querySelectorAll(".discount-filter").forEach(c => {
    c.addEventListener("change", () => {
      c.checked
        ? activeDiscounts.add(Number(c.value))
        : activeDiscounts.delete(Number(c.value));

      renderResults();
    });
  });

  /* Product card size selection */
  document.body.addEventListener("change", e => {
    const select = e.target.closest(".card-variant-select");

    if (!select) return;

    const card = select.closest(".product-card");
    const option = select.selectedOptions[0];

    const productId = select.value;

    selectedVariants.set(select.dataset.groupKey, productId);

    const price = Number(option.dataset.price) || 0;
    const mrp = Number(option.dataset.mrp) || 0;

    const discount = mrp > price
      ? Math.round((mrp - price) * 100 / mrp)
      : 0;

    /* Update card quantity controls for the selected size */
    updateCardQuantityUI(card, productId);

    /* Update Details button for the selected size */
    const detailsButton = card.querySelector(".details-button");

    if (detailsButton) {
      detailsButton.dataset.details = productId;
    }

    /* Update displayed price */
    card.querySelector("[data-card-price]").textContent =
      money(price);

    card.querySelector("[data-card-mrp]").textContent =
      mrp > price ? money(mrp) : "";

    card.querySelector("[data-card-discount-text]").textContent =
      discount ? `${discount}% OFF` : "";

    /* Update discount badge */
    const badge = card.querySelector(".badge");

    if (badge) {
      badge.textContent = discount ? `${discount}% OFF` : "";
      badge.style.display = discount ? "" : "none";
    }
  });
    /* Product and cart actions */
  document.body.addEventListener("click", e => {

    /* Product card quantity increase */
    const cardInc = e.target.closest("[data-card-inc]");

    if (cardInc) {
      addToCart(cardInc.dataset.cardInc);
      return;
    }

    /* Product card quantity decrease */
    const cardDec = e.target.closest("[data-card-dec]");

    if (cardDec) {
      const productId = cardDec.dataset.cardDec;

      const item = cart.find(
        x => String(x.id) === String(productId)
      );

      if (item) {
        item.qty--;

        if (item.qty <= 0) {
          cart = cart.filter(x => x !== item);
        }
      }

      saveCart();
      renderCart();

      renderClearanceSale();
      if ($("resultsPage").classList.contains("active-page")) {
        renderResults();
      }

      return;
    }

    /* Add to cart */
    const add = e.target.closest("[data-add]");

    if (add) {
      addToCart(add.dataset.add);
      return;
    }

    /* Product details */
    const detail = e.target.closest("[data-details]");

    if (detail) {
      openProductDetails(detail.dataset.details);
      return;
    }

    /* Cart increase */
    const inc = e.target.closest("[data-cart-inc]");

    if (inc) {
      const item = cart.find(
        i => i.key === inc.dataset.cartInc
      );

      if (item) item.qty++;

      saveCart();
      renderCart();

      return;
    }

    /* Cart decrease */
    const dec = e.target.closest("[data-cart-dec]");

    if (dec) {
      const item = cart.find(
        i => i.key === dec.dataset.cartDec
      );

      if (item) {
        item.qty = Math.max(1, item.qty - 1);
      }

      saveCart();
      renderCart();

      return;
    }

   /* Remove cart item */
const remove = e.target.closest("[data-cart-remove]");

if (remove) {
  cart = cart.filter(
    i => i.key !== remove.dataset.cartRemove
  );

  saveCart();
  renderCart();

  // Refresh product card quantities immediately
  renderClearanceSale();
      if ($("resultsPage").classList.contains("active-page")) {
    renderResults();
  }

  return;
}
  });

  /* Footer year */
  $("year").textContent = new Date().getFullYear();
}

/* ---------- INITIALIZATION ---------- */

async function init() {
  const catalogStatus=document.getElementById('catalogConnectionStatus');
  try {
    loadCart();
    bindEvents();
    if(catalogStatus){catalogStatus.textContent='Storefront scripts initialized · connecting to catalogue…';catalogStatus.classList.add('visible');}
    await loadGoogleSheetProducts();
    if(catalogStatus){catalogStatus.textContent=window.DAILY_AURA_CATALOG_STATUS||'Catalogue loaded, but no diagnostic status was returned.';catalogStatus.classList.add('visible');}
    renderCategories();
    renderClearanceSale();
    renderCart();
  } catch(error) {
    console.error('DailyAura initialization failed:',error);
    if(catalogStatus){catalogStatus.textContent='Storefront error: '+(error?.message||String(error))+' — open browser console for details.';catalogStatus.classList.add('visible');}
  }
}

init();
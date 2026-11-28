/* ---------- DAILY AURA STOREFRONT ---------- */

// Firebase client config (public catalogue read-only)
const DAILY_AURA_FIREBASE_CONFIG = { apiKey:"AIzaSyCazQt-6AHNcaPqO_0_CABsBy3nM4hFTQc",authDomain:"daulyaura.firebaseapp.com",projectId:"daulyaura",storageBucket:"daulyaura.firebasestorage.app",messagingSenderId:"221836237448",appId:"1:221836237448:web:f2b088c70297458d439d3d" };
if(window.firebase&&!firebase.apps.length) firebase.initializeApp(DAILY_AURA_FIREBASE_CONFIG);



const WHATSAPP_NUMBER = "918094595136";

/* ---------- SAMPLE PRODUCTS ---------- */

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
let stagedDiscountFilters = new Set();
let stagedCategoryFilters = new Set();
let selectedSubcategoryParent = "";

let activeBrandFilters = new Set();
let activeDiscounts = new Set();
let activeCategoryFilters = new Set();
let activeSubcategoryFilters = new Set();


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

let catalogCategories = [];

async function loadGoogleSheetProducts() {
  try {
    if (!window.firebase || !firebase.apps.length) {
      throw new Error("Firebase SDK or app initialization is missing.");
    }
    const db = firebase.firestore();
    const productsPromise = db.collection("publicCatalog").doc("items").collection("products").get();
    const categoriesPromise = db.collection("publicCatalog").doc("items").collection("config").doc("categories").get();
    const withTimeout = (promise, label, timeoutMs = 12000) => Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(label + " request timed out after " + (timeoutMs / 1000) + " seconds")), timeoutMs))
    ]);
    const [snapshot, categorySnapshot] = await Promise.all([
      withTimeout(productsPromise, "Products"),
      withTimeout(categoriesPromise, "Categories")
    ]);
    catalogCategories = categorySnapshot.exists && Array.isArray(categorySnapshot.data()?.items)
      ? categorySnapshot.data().items
      : [];
    const rows = [];
    snapshot.docs.forEach(doc => {
      const p = doc.data() || {};
      if (p.status && p.status !== "Published") return;
      const baseVariant = {label:p.size||p.variant||"Regular",mrp:p.mrp||0,sale:p.sale||p.price||0,image:p.image||""};
      const extraVariants = Array.isArray(p.variants) ? p.variants : [];
      const variants = [baseVariant, ...extraVariants].filter((v,i,all) => {
        const label=String(v.label||v.size||"").trim().toLowerCase();
        const mrp=Number(v.mrp??p.mrp??0);
        const sale=Number(v.sale??v.price??p.sale??0);
        return all.findIndex(x=>String(x.label||x.size||"").trim().toLowerCase()===label&&Number(x.mrp??p.mrp??0)===mrp&&Number(x.sale??x.price??p.sale??0)===sale)===i;
      });
      variants.forEach((v,i) => rows.push({
        id:String(p.id||doc.id)+(variants.length>1?"-"+i:""),
        name:p.name||"Product",brand:p.brand||"Other",category:p.category||"Other",
        subcategory:p.subcategory||"",variant:v.label||v.size||p.size||"",
        mrp:Number(v.mrp??p.mrp??0),price:Number(v.sale??v.price??p.sale??0),
        image:v.image||p.image||"",
        clearingOut:!!p.clearingOut,
        outOfStock:!!(v.outOfStock??v.stockOut??p.outOfStock),
        active:true
      }));
    });
    products = rows;
    window.DAILY_AURA_CATALOG_STATUS = rows.length
      ? "Firebase connected · "+rows.length+" product/variant rows loaded."
      : "Firebase connected · no published products found.";
    console.info(window.DAILY_AURA_CATALOG_STATUS);
  } catch(error) {
    products = [];
    catalogCategories = [];
    window.DAILY_AURA_CATALOG_STATUS = "Catalogue connection failed · "+(error?.message||String(error))+" · no fallback or sample products are shown.";
    console.error(window.DAILY_AURA_CATALOG_STATUS,error);
  }
}
/* ---------- PRODUCT IMAGES ---------- */

function productImage(p) {
  return p.image
    ? `<img class="product-image"
        src="${safeText(p.image)}" data-base-image="${safeText(p.image)}"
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
        rows: []
      });
    }

    const g = map.get(key);

    g.rows.push(p);

    if (!g.image && p.image) {
      g.image = p.image;
    }
  });

  return [...map.values()].map(g => {
    // Preserve catalogue order: the base/Regular variant should not be replaced
    // by the cheapest variant simply because its price is lower.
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
  const product = products.find(x => String(x.id) === String(productId));
  if (!actions) return;

  actions.innerHTML = `
    ${qty > 0
      ? `
        <div class="card-quantity-control">
          <button class="card-qty-btn" data-card-dec="${safeText(productId)}">−</button>
          <span class="card-qty-value">${qty}</span>
          <button class="card-qty-btn" data-card-inc="${safeText(productId)}" ${product?.outOfStock ? "disabled aria-disabled='true'" : ""}>+</button>
        </div>
      `
      : `
        <button class="add-button" data-add="${safeText(productId)}" ${product?.outOfStock ? "disabled aria-disabled='true'" : ""}>
          ${product?.outOfStock ? "Out of Stock" : "+ Add to cart"}
        </button>
      `
    }
    <button class="details-button" data-details="${safeText(productId)}">Details</button>
  `;
}
function productCard(g) {
  const p = getSelectedVariantForGroup(g);
  const d = discountOf(p);
  const hasVariants = g.rows.length > 1;
  return `
    <article class="product-card premium-product-card">
      <div class="product-image-wrap premium-product-image-wrap">
        ${d ? `<span class="badge premium-discount-badge">${d}% OFF</span>` : ""}${p.outOfStock ? '<span class="badge out-of-stock-badge">OUT OF STOCK</span>' : ""}
        ${productImage(p)}
        <span class="product-placeholder ${p.image ? "hidden" : ""}">🧴</span>
      </div>
      <div class="product-info premium-product-info">
        <div class="product-brand premium-product-brand">${safeText(g.brand)}</div>
        <div class="product-name premium-product-name">${safeText(g.name)}</div>
        ${hasVariants ? `
          <label class="card-variant-label premium-variant-label">
            <span>Available sizes</span>
            <select class="card-variant-select" data-group-key="${safeText(g.groupKey)}">
              ${g.rows.map(v => `<option value="${safeText(v.id)}" data-image="${safeText(v.image||g.image||"")}" data-price="${v.price}" data-mrp="${v.mrp}" data-variant="${safeText(v.variant)}" ${v.id === p.id ? "selected" : ""}>${safeText(v.variant)}${v.outOfStock ? " · Out of stock" : ""} · ${money(v.price)}</option>`).join("")}
            </select>
          </label>
        ` : `<p class="product-variant premium-product-variant">${safeText(p.variant || p.subcategory || "")}</p>`}
        <div class="price-line premium-price-line">
          <span class="price" data-card-price>${money(p.price)}</span>
          <span class="mrp" data-card-mrp>${p.mrp > p.price ? money(p.mrp) : ""}</span>
          <span class="discount" data-card-discount-text>${d ? `${d}% OFF` : ""}</span>
        </div>
        ${p.mrp > p.price ? `<div class="card-savings" data-card-savings>✨ You save ${money(p.mrp-p.price)}</div>` : `<div class="card-savings hidden" data-card-savings></div>`}
        <div class="card-actions premium-card-actions">
          ${getCartQuantity(p.id) > 0 ? `
            <div class="card-quantity-control">
              <button class="card-qty-btn" data-card-dec="${safeText(p.id)}" aria-label="Decrease quantity">−</button>
              <span class="card-qty-value">${getCartQuantity(p.id)}</span>
              <button class="card-qty-btn" data-card-inc="${safeText(p.id)}" aria-label="Increase quantity" ${p.outOfStock ? "disabled aria-disabled='true'" : ""}>+</button>
            </div>
          ` : `<button class="add-button premium-add-button" data-add="${safeText(p.id)}" ${p.outOfStock?'disabled aria-disabled="true"':""}>${p.outOfStock?"Out of Stock":"＋ Add to cart"}</button>`}
          <button class="details-button premium-details-button" data-details="${safeText(p.id)}">View</button>
        </div>
      </div>
    </article>
  `;
}

/* ---------- HOMEPAGE CATEGORIES ---------- */

function categoryIconFor(name){const meta=CATEGORY_META.find(c=>c.name.toLowerCase()===String(name).toLowerCase());if(meta)return meta.icon;const n=String(name).toLowerCase();if(n.includes("baby"))return "👶";if(n.includes("oral"))return "🦷";if(n.includes("men"))return "🧔";if(n.includes("home"))return "🏠";if(n.includes("food"))return "🍪";return "🛍️";}
function renderCategories(){const productCats=[...new Set(products.filter(p=>p.active).map(p=>p.category).filter(Boolean))];const masterNames=catalogCategories.map(c=>String(c?.name||'').trim()).filter(Boolean);const cats=[...masterNames,...productCats.filter(p=>!masterNames.some(n=>n.toLowerCase()===p.toLowerCase()))].sort((a,b)=>a.localeCompare(b));const tile=name=>`<button class="category-tile" data-category="${safeText(name)}"><span class="category-icon">${categoryIconFor(name)}</span><strong>${safeText(name)}</strong></button>`;const allTile='<button class="category-tile all-products-tile" data-category="All"><span class="category-icon">🛍️</span><strong>All Products</strong></button>'; $("categoryTiles").innerHTML=allTile+cats.map(tile).join("");const all=$("allCategoryTiles");if(all)all.innerHTML=allTile+cats.map(tile).join("");}
function renderClearanceSale(){const rows=products.filter(p=>p.active&&p.clearingOut);const groups=groupProducts(rows).slice(0,8);const grid=$("clearanceGrid");if(grid)grid.innerHTML=groups.map(productCard).join("")||`<div class="muted clearance-empty">Clearance Sale products will appear here when marked <strong>Clearing Out</strong> in Product Manager.</div>`;}

/* ---------- PAGE NAVIGATION ---------- */

function showPage(page){$("homePage").classList.toggle("active-page",page==="home");$("resultsPage").classList.toggle("active-page",page==="results");$("categoriesPage")?.classList.toggle("active-page",page==="categories");$("subcategoryPage")?.classList.toggle("active-page",page==="subcategory");window.scrollTo({top:0,behavior:"smooth"});}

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
    const value=btn.dataset.suggestValue;
    const type=btn.dataset.suggestType;
    hideSearchSuggestions();
    $("searchInput").value=value;
    if(type==="category"){
      selectCategory(value);
    }else if(type==="brand"){
      currentQuery="";
      selectedCategory="All";
      selectedSubcategory="All";
      activeBrandFilters=new Set([value]);
      activeDiscounts.clear();
      activeCategoryFilters.clear();
      activeSubcategoryFilters.clear();
      document.querySelectorAll(".nav-category").forEach(button=>button.classList.toggle("active",button.dataset.category==="All"));
      renderResults();
      showPage("results");
    }else{
      searchProducts(value);
    }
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
    if (term.length >= 2 && searchableText.split(" ").some(word => word.startsWith(term))) return true;
    // Avoid fuzzy substring matches on short tokens (e.g. "de" matching "deo").
    // Synonyms only activate when the query token is an exact alias or a full word.
    const group = SEARCH_SYNONYM_GROUPS.find(list =>
      list.some(alias => {
        const normalizedAlias = normalizeSearchText(alias);
        return normalizedAlias === term ||
          normalizedAlias.split(" ").includes(term);
      })
    );
    return group ? group.some(alias => {
      const normalizedAlias = normalizeSearchText(alias);
      return searchableText.includes(normalizedAlias) ||
        normalizedAlias.split(" ").some(word => searchableText.split(" ").includes(word));
    }) : false;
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

  if (currentQuery) {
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
  const cats=[...new Set(products.filter(p=>p.active).map(p=>p.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b));const catTarget=$("categoryFilterChoices");if(catTarget)catTarget.innerHTML=cats.map(c=>`<label class="brand-choice"><input type="checkbox" value="${safeText(c)}" ${stagedCategoryFilters.has(c)?"checked":""}><span>${safeText(c)}</span></label>`).join("");
}

function updateBrandFilterBadge() {
  const badge = $("brandFilterBadge");
  if (!badge) return;
  const total = activeBrandFilters.size + activeDiscounts.size;
  badge.textContent = total;
  badge.classList.toggle("hidden", total === 0);
}

function openBrandFilters() {
  stagedBrandFilters = new Set(activeBrandFilters);
  stagedDiscountFilters = new Set(activeDiscounts);
  stagedCategoryFilters = new Set(activeCategoryFilters);
  $("brandSearchInput").value = "";
  renderBrandFilterChoices();
  document.querySelectorAll("#discountFilterChoices input").forEach(cb => cb.checked = stagedDiscountFilters.has(Number(cb.value)));
  document.querySelectorAll("#categoryFilterChoices input").forEach(cb=>cb.checked=stagedCategoryFilters.has(cb.value));
  $("brandFilterModal").classList.remove("hidden");
}
function closeBrandFilters() { $("brandFilterModal").classList.add("hidden"); }

/* ---------- FILTER OPTIONS ---------- */

function renderFilterOptions() { /* Filters are now contained in the toolbar modal. */ }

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
  if (p.outOfStock) { showToast("This product is currently out of stock"); return; }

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

function syncCartWithCatalog() {
  const before = cart.length;
  cart = cart.flatMap(item => {
    const product = products.find(p => String(p.id) === String(item.id));
    if (!product) return [];
    item.name = product.name;
    item.brand = product.brand;
    item.variant = product.variant || item.variant || "";
    item.image = product.image || item.image || "";
    item.price = product.price;
    item.mrp = product.mrp;
    item.outOfStock = !!product.outOfStock;
    item.qty = Math.max(1, Number(item.qty) || 1);
    return [item];
  });
  if (before !== cart.length || cart.some(item => item.outOfStock)) saveCart();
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

  const cartCountEl = $("cartCount");
  if (cartCountEl) cartCountEl.textContent = count;
  const drawerCartCountEl = $("drawerCartCount");
  if (drawerCartCountEl) drawerCartCountEl.textContent = count ? `(${count})` : "";
  const cartSubtotalEl = $("cartSubtotal");
  if (cartSubtotalEl) cartSubtotalEl.textContent = money(subtotal);
  const cartTotalMrpEl = $("cartTotalMrp");
  if (cartTotalMrpEl) cartTotalMrpEl.textContent = money(totalMrp);
  const cartSavingsEl = $("cartSavings");
  if (cartSavingsEl) cartSavingsEl.textContent = money(savings);
  const cartDiscountPercentEl = $("cartDiscountPercent");
  if (cartDiscountPercentEl) cartDiscountPercentEl.textContent = `${discountPercent}% OFF`;
  const cartOrderTotalEl = $("cartOrderTotal");
  if (cartOrderTotalEl) cartOrderTotalEl.textContent = money(subtotal);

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
            <button data-cart-inc="${safeText(item.key)}" aria-label="Increase quantity" ${item.outOfStock ? 'disabled aria-disabled="true"' : ""}>+</button>
          </div>
          ${item.outOfStock ? '<small class="cart-stock-warning">Currently out of stock</small>' : ""}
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
  if (cart.some(item => item.outOfStock)) {
    showToast("Remove unavailable products before checkout");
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
              onerror="this.style.display='none';this.parentElement.insertAdjacentText('beforeend','🧴')">`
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
                    ${safeText(v.variant || "Variant")}${v.outOfStock ? " · Out of stock" : ""}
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

          <button id="detailQtyPlus" ${selected.outOfStock ? "disabled aria-disabled='true'" : ""}>+</button>
        </div>

        <button class="primary-button full-width"
          id="detailAddBtn" ${selected.outOfStock ? 'disabled aria-disabled="true"' : ""}>
          ${selected.outOfStock ? "Out of Stock" : "Add to cart · " + money(selected.price * detailQty)}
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

  const detailMinusEl = $("detailQtyMinus");
  if (detailMinusEl) detailMinusEl.onclick = () => {
    detailQty = Math.max(1, detailQty - 1);
    renderProductDetail();
  };

  const detailPlusEl = $("detailQtyPlus");
  if (detailPlusEl) detailPlusEl.onclick = () => {
    const current = variants[detailVariantIndex] || variants[0];
    if (current?.outOfStock) return;
    detailQty++;
    renderProductDetail();
  };

    const detailAddEl = $("detailAddBtn");
    if (detailAddEl) detailAddEl.onclick = () => {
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
  stagedBrandFilters.clear();
  stagedDiscountFilters.clear();

  document.querySelectorAll(
    ".brand-filter, .category-filter, .subcategory-filter, .discount-filter, #discountFilterChoices input"
  ).forEach(c => c.checked = false);

  if ($("brandFilterBadge")) {
    $("brandFilterBadge").textContent = "0";
    $("brandFilterBadge").classList.add("hidden");
  }
  renderResults();
}

/* ---------- SELECT CATEGORY ---------- */

function selectCategory(category) {
  if(category==="All"){selectedCategory="All";selectedSubcategory="All";currentQuery="";activeBrandFilters.clear();activeDiscounts.clear();activeCategoryFilters.clear();activeSubcategoryFilters.clear();renderResults();showPage("results");return;}
  openSubcategories(category);
}
function openSubcategories(category){
  selectedSubcategoryParent=category;
  const subs=[...new Set(products.filter(p=>p.active&&String(p.category).toLowerCase()===category.toLowerCase()).map(p=>p.subcategory).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  $("subcategoryPageTitle").textContent=category;
  const tile=name=>`<button class="category-tile" data-subcategory-open="${safeText(name)}"><span class="category-icon">${categoryIconFor(name)}</span><strong>${safeText(name)}</strong></button>`;
  $("subcategoryTiles").innerHTML=subs.map(tile).join("")||'<p class="muted">No subcategories available.</p>';
  showPage("subcategory");
}
function selectSubcategory(subcategory){
  selectedCategory=selectedSubcategoryParent;selectedSubcategory=subcategory;currentQuery="";activeBrandFilters.clear();activeDiscounts.clear();activeCategoryFilters.clear();activeSubcategoryFilters.clear();renderResults();showPage("results");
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

  $("subcategoryTiles").addEventListener("click",e=>{const b=e.target.closest("[data-subcategory-open]");if(b)selectSubcategory(b.dataset.subcategoryOpen);});
  $("backSubcategoryHome").onclick=()=>{renderCategories();showPage("categories");};
  $("backCategoriesHome").onclick = () => showPage("home");


  /* New Arrivals section removed */

  /* Mobile navigation */
  document.querySelectorAll("[data-mobile-nav]").forEach(btn=>btn.addEventListener("click",()=>{
    const action=btn.dataset.mobileNav;
    document.querySelectorAll(".mobile-nav-item").forEach(n=>n.classList.toggle("active",n===btn));
    if(action==="home") showPage("home");
    if(action==="categories"){renderCategories();showPage("categories");}
    if(action==="search"){showPage("results");$("searchInput").focus();window.scrollTo({top:0,behavior:"smooth"});}
    if(action==="cart") openCart();
  }));

  /* Navigation and cart */
  $("backHomeBtn").onclick = () => showPage("home");

  if($("openCartBtn")) $("openCartBtn").onclick = openCart;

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
  $("resetBrandFilter").onclick = () => { stagedBrandFilters.clear(); stagedDiscountFilters.clear(); stagedCategoryFilters.clear(); renderBrandFilterChoices($("brandSearchInput").value); document.querySelectorAll("#discountFilterChoices input").forEach(cb => cb.checked = false); document.querySelectorAll("#categoryFilterChoices input").forEach(cb=>cb.checked=false); };
  $("applyBrandFilter").onclick = () => { activeBrandFilters = new Set(stagedBrandFilters); activeDiscounts = new Set(stagedDiscountFilters); activeCategoryFilters = new Set(stagedCategoryFilters); closeBrandFilters(); renderResults(); };
  $("categoryFilterChoices").addEventListener("change",e=>{const cb=e.target.closest("input[type=checkbox]");if(!cb)return;cb.checked?stagedCategoryFilters.add(cb.value):stagedCategoryFilters.delete(cb.value);});

  /* Sorting */
  $("sortSelect").onchange = renderResults;

  /* Clear filters: sidebar controls were removed; reset remains in modal. */
  if ($("emptyResetBtn")) $("emptyResetBtn").onclick = clearFilters;

  /* Discount options are staged in the combined Filter modal. */
  $("discountFilterChoices").addEventListener("change", e => {
    const cb = e.target.closest("input[type=checkbox]");
    if (!cb) return;
    cb.checked ? stagedDiscountFilters.add(Number(cb.value)) : stagedDiscountFilters.delete(Number(cb.value));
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

    /* Update selected variant image on the product card */
    const cardImage = card.querySelector(".product-image");
    const variantImage = option.dataset.image || "";
    if (cardImage && variantImage) {
      cardImage.src = variantImage;
      cardImage.style.display = "";
    } else if (cardImage && !variantImage) {
      cardImage.src = cardImage.dataset.baseImage || cardImage.src;
    }

    /* Update displayed price */
    card.querySelector("[data-card-price]").textContent =
      money(price);

    card.querySelector("[data-card-mrp]").textContent =
      mrp > price ? money(mrp) : "";

    card.querySelector("[data-card-discount-text]").textContent =
      discount ? `${discount}% OFF` : "";

    const savingsEl = card.querySelector("[data-card-savings]");
    if (savingsEl) {
      savingsEl.textContent = mrp > price ? "✨ You save " + money(mrp - price) : "";
      savingsEl.classList.toggle("hidden", mrp <= price);
    }

    /* Update discount badge */
    const discountBadge = card.querySelector(".premium-discount-badge");
    if (discountBadge) {
      discountBadge.textContent = discount ? `${discount}% OFF` : "";
      discountBadge.style.display = discount ? "" : "none";
    }
    let stockBadge = card.querySelector(".out-of-stock-badge");
    const selectedProduct = products.find(x => String(x.id) === String(productId));
    if (selectedProduct?.outOfStock && !stockBadge) {
      stockBadge = document.createElement("span");
      stockBadge.className = "badge out-of-stock-badge";
      stockBadge.textContent = "OUT OF STOCK";
      card.querySelector(".product-image-wrap")?.appendChild(stockBadge);
    } else if (!selectedProduct?.outOfStock && stockBadge) {
      stockBadge.remove();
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

      if (item) {
        const product = products.find(p => String(p.id) === String(item.id));
        if (product?.outOfStock) {
          showToast("This product is currently out of stock");
          return;
        }
        item.qty++;
      }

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
  const footerYear = $("year");
  if (footerYear) footerYear.textContent = new Date().getFullYear();
}

/* ---------- INITIALIZATION ---------- */

async function init() {
  try {
    loadCart();
    bindEvents();
    await loadGoogleSheetProducts();
    syncCartWithCatalog();
    renderCategories();
    renderClearanceSale();
    renderCart();
  } catch(error) {
    console.error('DailyAura initialization failed:',error);
    console.error("DailyAura catalogue load failed; see console details.");
  }
}

init();
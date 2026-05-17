const STORAGE_KEY = "reverse-store-mvp-v1";

const taxonomy = {
  打底: ["T恤", "背心", "吊带", "打底衫", "保暖内衣", "运动内衣"],
  中间层: ["衬衫", "针织", "卫衣", "抓绒", "马甲", "轻薄羽绒"],
  外套: ["防晒衣", "冲锋衣", "夹克", "西装", "风衣", "大衣", "羽绒服"],
  下装: ["长裤", "短裤", "半身裙", "运动裤", "打底裤"],
  鞋履: ["运动鞋", "休闲鞋", "正式鞋", "靴子", "凉鞋", "居家鞋"],
  包袋: ["通勤包", "运动包", "旅行包", "托特包"],
  配饰: ["帽子", "眼镜", "腰带", "围巾", "饰品", "袜子"],
  运动: ["滑雪", "游泳", "跑步", "瑜伽", "健身", "徒步", "骑行", "球类"],
};

const colorOptions = [
  ["白色", "#f6f1ea"],
  ["黑色", "#111111"],
  ["灰色", "#8a8a8a"],
  ["蓝色", "#315f8f"],
  ["绿色", "#263e0f"],
  ["红色", "#b43a32"],
  ["粉色", "#e6a6b6"],
  ["黄色", "#d8b23d"],
  ["棕色", "#8c5f3d"],
  ["米色", "#d8c6a3"],
  ["紫色", "#72539a"],
  ["多色", "#6f6f6f"],
];

const defaultState = {
  items: [],
  bag: [],
  looks: [],
  heroImage: "",
  filter: {
    department: "全部",
    subcategory: "全部",
  },
};

let state = loadState();
let isAddingItem = false;
let menuDepartment = "";
let activeLookId = "";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? normalizeState({ ...structuredClone(defaultState), ...saved }) : structuredClone(defaultState);
  } catch {
    return structuredClone(defaultState);
  }
}

function normalizeState(nextState) {
  nextState.items = (nextState.items || []).map(normalizeItem);
  nextState.filter = structuredClone(defaultState.filter);
  return nextState;
}

function normalizeFilter(filter) {
  if (filter.department === "服装") return { department: "全部", subcategory: "全部" };
  if (!filter.department || (filter.department !== "全部" && !taxonomy[filter.department])) {
    return { department: "全部", subcategory: "全部" };
  }
  const subcategories = taxonomy[filter.department] || [];
  return {
    department: filter.department,
    subcategory:
      filter.subcategory === "全部" || subcategories.includes(filter.subcategory) ? filter.subcategory : "全部",
  };
}

function normalizeItem(item) {
  if (taxonomy[item.department]?.includes(item.subcategory)) return item;
  const mapped = departmentForSubcategory(item.subcategory, item.department);
  return { ...item, department: mapped.department, subcategory: mapped.subcategory };
}

function departmentForSubcategory(subcategory, fallbackDepartment = "打底") {
  for (const [department, subcategories] of Object.entries(taxonomy)) {
    if (subcategories.includes(subcategory)) return { department, subcategory };
  }
  if (subcategory === "上衣") return { department: "打底", subcategory: "T恤" };
  if (subcategory === "连衣裙") return { department: "打底", subcategory: "吊带" };
  if (subcategory === "牛仔裤") return { department: "下装", subcategory: "长裤" };
  if (["泳衣", "泳裤"].includes(subcategory)) return { department: "运动", subcategory: "游泳" };
  if (["滑雪服", "滑雪裤", "滑雪鞋"].includes(subcategory)) return { department: "运动", subcategory: "滑雪" };
  if (["正装鞋", "高跟鞋"].includes(subcategory)) return { department: "鞋履", subcategory: "正式鞋" };
  if (["包袋", "日常包", "单肩包", "手提包", "钱包"].includes(subcategory)) {
    return { department: "包袋", subcategory: "通勤包" };
  }
  if (subcategory === "双肩包") return { department: "包袋", subcategory: "旅行包" };
  if (["墨镜"].includes(subcategory)) return { department: "配饰", subcategory: "眼镜" };
  if (["丝巾"].includes(subcategory)) return { department: "配饰", subcategory: "围巾" };
  if (["珠宝首饰", "首饰", "耳饰", "手表", "发饰", "穿戴甲"].includes(subcategory)) {
    return { department: "配饰", subcategory: "饰品" };
  }
  if (fallbackDepartment === "鞋履") return { department: "鞋履", subcategory: "休闲鞋" };
  if (fallbackDepartment === "配饰") return { department: "配饰", subcategory: "饰品" };
  return { department: "打底", subcategory: "T恤" };
}

function saveState() {
  const { filter, ...persistentState } = state;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persistentState));
}

function id() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[char];
  });
}

function wearCount(itemId) {
  return state.looks.filter((look) => look.itemIds.includes(itemId)).length;
}

function costPerWear(item) {
  const count = wearCount(item.id);
  if (!item.price || !count) return "待复穿";
  return `¥${Math.round(item.price / count)}`;
}

function filteredItems() {
  return state.items.filter((item) => {
    const departmentOk = state.filter.department === "全部" || item.department === state.filter.department;
    const subOk = state.filter.subcategory === "全部" || item.subcategory === state.filter.subcategory;
    return departmentOk && subOk;
  });
}

function renderAll() {
  renderHero();
  renderHeroStatus();
  renderDepartmentTabs();
  renderSubcategories();
  renderCategoryMenu();
  renderProducts();
  renderBag();
  renderDiary();
  renderInsights();
  updateNav();
  saveState();
}

function renderCategoryMenu() {
  const primary = $("#categoryPrimary");
  const secondary = $("#categorySecondary");
  if (!primary || !secondary) return;
  const departments = ["全部", ...Object.keys(taxonomy)];
  primary.hidden = Boolean(menuDepartment);
  secondary.hidden = !menuDepartment;
  primary.innerHTML = "";
  departments.forEach((department) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = department;
    button.className = department === menuDepartment ? "active" : "";
    button.addEventListener("click", () => {
      if (department === "全部") {
        selectCategoryFromMenu("全部", "全部");
        return;
      }
      menuDepartment = department;
      renderCategoryMenu();
    });
    primary.append(button);
  });

  secondary.innerHTML = "";
  if (!menuDepartment) {
    return;
  }
  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "category-back";
  backButton.textContent = "返回一级分类";
  backButton.addEventListener("click", () => {
    menuDepartment = "";
    renderCategoryMenu();
  });
  secondary.append(backButton);

  const heading = document.createElement("div");
  heading.className = "category-current";
  heading.textContent = menuDepartment;
  secondary.append(heading);

  const currentDepartment = menuDepartment;
  ["全部", ...(taxonomy[currentDepartment] || [])].forEach((subcategory) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = subcategory;
    button.className =
      state.filter.department === currentDepartment && state.filter.subcategory === subcategory ? "active" : "";
    button.addEventListener("click", () => {
      selectCategoryFromMenu(currentDepartment, subcategory);
    });
    secondary.append(button);
  });
}

function renderHero() {
  const hero = $(".hero");
  if (state.heroImage) {
    hero.style.setProperty("--hero-image", `url("${state.heroImage}")`);
    hero.classList.add("has-custom-bg");
  } else {
    hero.style.removeProperty("--hero-image");
    hero.classList.remove("has-custom-bg");
  }
}

function renderHeroStatus() {
  const totalItems = state.items.length;
  const totalWears = state.items.reduce((sum, item) => sum + wearCount(item.id), 0);
  const idleItems = state.items.filter((item) => wearCount(item.id) === 0).length;
  $("#heroStatus").textContent = `${totalItems} 件单品 · ${totalWears} 次复穿 · ${idleItems} 件闲置`;
}

function renderDepartmentTabs() {
  $$(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.department === state.filter.department);
  });
}

function renderSubcategories() {
  const bar = $("#subcategoryBar");
  const activeDepartment = state.filter.department;
  const subcats = activeDepartment === "全部" ? [...new Set(Object.values(taxonomy).flat())] : taxonomy[activeDepartment] || [];
  bar.innerHTML = "";
  ["全部", ...subcats].forEach((subcategory) => {
    const button = document.createElement("button");
    button.className = `chip ${state.filter.subcategory === subcategory ? "active" : ""}`;
    button.type = "button";
    button.textContent = subcategory;
    button.addEventListener("click", () => {
      state.filter.subcategory = subcategory;
      renderAll();
    });
    bar.append(button);
  });
}

function renderProducts() {
  const grid = $("#productGrid");
  const template = $("#productTemplate");
  const products = filteredItems();
  grid.innerHTML = "";

  if (!products.length) {
    const empty = document.createElement("div");
    empty.className = "empty empty-products";
    empty.innerHTML = "<p>这里还没有单品。先添加一件已有衣物。</p>";
    empty.append(createAddItemButton("empty-add-button"));
    grid.append(empty);
    return;
  }

  grid.append(createAddProductCard());

  products.forEach((item) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const imageButton = card.querySelector(".product-image");
    imageButton.style.setProperty("--item-color", item.color);
    imageButton.addEventListener("click", () => openDetail(item.id));
    if (item.productImage) {
      imageButton.classList.add("has-photo");
      imageButton.innerHTML = `<img src="${item.productImage}" alt="${escapeHtml(item.name)}" />`;
    } else {
      card.querySelector(".garment").className = `garment ${item.subcategory}`;
    }
    card.querySelector(".product-copy p").textContent = item.department;
    card.querySelector(".product-copy h3").textContent = item.name;
    card.querySelector(".product-copy span").textContent = `${item.subcategory} / ${item.season} / ${wearCount(item.id)} 次`;

    const saveButton = card.querySelector(".save-button");
    saveButton.classList.toggle("in-bag", state.bag.includes(item.id));
    saveButton.textContent = "";
    saveButton.setAttribute("aria-label", state.bag.includes(item.id) ? "移出今日衣单" : "加入今日衣单");
    saveButton.addEventListener("click", () => toggleBag(item.id));
    grid.append(card);
  });
}

function createAddItemButton(className) {
  const button = document.createElement("button");
  button.className = className;
  button.type = "button";
  button.textContent = "+";
  button.setAttribute("aria-label", "添加单品");
  button.addEventListener("click", () => setView("add"));
  return button;
}

function createAddProductCard() {
  const card = document.createElement("article");
  card.className = "product-card add-product-card";
  const button = createAddItemButton("add-card-button");
  const copy = document.createElement("div");
  copy.className = "product-copy";
  copy.innerHTML = "<p>反向上新</p><h3>添加单品</h3><span>把已有衣物加入档案</span>";
  card.append(button, copy);
  return card;
}

function openDetail(itemId) {
  const item = state.items.find((entry) => entry.id === itemId);
  if (!item) return;
  const dialog = $("#detailDialog");
  const inBag = state.bag.includes(item.id);
  const productVisual = item.productImage
    ? `<img src="${item.productImage}" alt="${escapeHtml(item.name)}" />`
    : `<div class="garment ${item.subcategory}" style="--item-color:${item.color}"></div>`;
  const modelVisual = item.modelImage
    ? `<img src="${item.modelImage}" alt="${escapeHtml(item.name)}上身图" />`
    : "";
  $("#detailContent").innerHTML = `
    <div class="detail-layout">
      <div class="detail-gallery">
        <div class="detail-shot" style="--item-color:${item.color}">
          ${productVisual}
        </div>
        <div class="detail-shot ${item.modelImage ? "" : "model-shot"}" style="--model-top:${item.color}">
          ${modelVisual}
        </div>
      </div>
      <div class="detail-copy">
        <p>${escapeHtml(item.department)} / ${escapeHtml(item.subcategory)}</p>
        <h2>${escapeHtml(item.name)}</h2>
        <span class="detail-subtitle">每件衣服，都有自己的使用价值。</span>
        <div class="meta-list">
          <div class="meta"><span>季节</span><strong>${escapeHtml(item.season)}</strong></div>
          <div class="meta"><span>材质</span><strong>${escapeHtml(item.material)}</strong></div>
          <div class="meta"><span>颜色</span><strong><i class="color-chip" style="--chip:${item.color}"></i>${escapeHtml(colorName(item.color))}</strong></div>
          <div class="meta"><span>场景</span><strong>${escapeHtml(item.scene || "未设置")}</strong></div>
          <div class="meta"><span>购入价</span><strong>${item.price ? `¥${item.price}` : "未记录"}</strong></div>
          <div class="meta"><span>穿着次数</span><strong>${wearCount(item.id)}</strong></div>
          <div class="meta"><span>单次成本</span><strong>${costPerWear(item)}</strong></div>
        </div>
        <p class="detail-note">${escapeHtml(item.note || "这件单品还没有备注。")}</p>
        <div class="detail-actions">
          <button class="dark-button" id="detailBagButton" type="button">${inBag ? "移出今日衣单" : "加入今日衣单"}</button>
          <button class="text-button" id="editItemButton" type="button">编辑档案</button>
        </div>
      </div>
    </div>
  `;
  $("#detailBagButton").addEventListener("click", () => {
    toggleBag(item.id);
    dialog.close();
  });
  $("#editItemButton").addEventListener("click", () => openEditDialog(item.id));
  dialog.showModal();
}

function openEditDialog(itemId) {
  const item = state.items.find((entry) => entry.id === itemId);
  if (!item) return;
  const form = $("#editForm");
  form.elements.id.value = item.id;
  form.elements.name.value = item.name;
  form.elements.season.value = item.season;
  setColorField(form, item.color);
  form.elements.material.value = item.material;
  form.elements.price.value = item.price || "";
  form.elements.scene.value = item.scene || "通勤";
  form.elements.note.value = item.note || "";
  populateDepartmentSelect($("#editDepartmentInput"), item.department);
  updateSubcategorySelect($("#editSubcategoryInput"), item.department, item.subcategory);
  $("#detailDialog").close();
  $("#editDialog").showModal();
}

function clearItemImage(itemId, field) {
  state.items = state.items.map((item) => (item.id === itemId ? { ...item, [field]: "" } : item));
  saveState();
  renderAll();
}

function renderColorFields() {
  $$("[data-color-options]").forEach((container) => {
    const field = container.closest(".color-field");
    const input = field?.querySelector('input[name="color"]');
    if (!field || !input) return;
    container.innerHTML = "";
    colorOptions.forEach(([name, value]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "color-option";
      button.dataset.color = value;
      button.dataset.name = name;
      button.innerHTML = `<i style="--swatch:${value}"></i><span>${name}</span>`;
      button.addEventListener("click", () => setColorField(field, value));
      container.append(button);
    });
    setColorField(field, input.value || colorOptions[0][1]);
  });
}

function setColorField(scope, value) {
  const field = scope.closest?.(".color-field") || scope.querySelector?.(".color-field") || scope;
  const input = field.querySelector('input[name="color"]');
  if (!input) return;
  input.value = value || colorOptions[0][1];
  const activeName = colorName(input.value);
  field.querySelectorAll(".color-option").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.color.toLowerCase() === input.value.toLowerCase() || button.dataset.name === activeName,
    );
  });
}

function deleteItem(itemId) {
  if (!confirm("确定删除这件单品？相关穿搭记录会保留，但不再显示这件单品名称。")) return;
  state.items = state.items.filter((item) => item.id !== itemId);
  state.bag = state.bag.filter((idValue) => idValue !== itemId);
  state.looks = state.looks.map((look) => ({
    ...look,
    itemIds: look.itemIds.filter((idValue) => idValue !== itemId),
  }));
  $("#detailDialog").close();
  $("#editDialog").close();
  renderAll();
}

async function saveEditedItem(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const itemId = form.get("id");
  const existing = state.items.find((item) => item.id === itemId);
  if (!existing) return;
  const productImage = await imageFileToCoverDataUrl(form.get("productImage"), 900, 1200);
  const modelImage = await imageFileToDataUrl(form.get("modelImage"), 1100);
  state.items = state.items.map((item) =>
    item.id === itemId
      ? {
          ...item,
          name: form.get("name").trim(),
          department: form.get("department"),
          subcategory: form.get("subcategory"),
          season: form.get("season"),
          color: form.get("color"),
          material: form.get("material"),
          price: Number(form.get("price")) || 0,
          scene: form.get("scene"),
          note: form.get("note").trim(),
          productImage: productImage || existing.productImage || "",
          modelImage: modelImage || existing.modelImage || "",
        }
      : item,
  );
  event.currentTarget.reset();
  resetFileFields(event.currentTarget);
  $("#editDialog").close();
  renderAll();
  setView("shop");
  openDetail(itemId);
}

function toggleBag(itemId) {
  state.bag = state.bag.includes(itemId)
    ? state.bag.filter((idValue) => idValue !== itemId)
    : [...state.bag, itemId];
  renderAll();
}

function renderBag() {
  $("#bagCount").textContent = state.bag.length;
  const container = $("#bagItems");
  const items = state.bag.map((itemId) => state.items.find((item) => item.id === itemId)).filter(Boolean);
  container.innerHTML = "";
  if (!items.length) {
    container.innerHTML = '<div class="empty">今日衣单是空的，先去反向上新加入单品。</div>';
    return;
  }
  items.forEach((item) => {
    const line = document.createElement("div");
    line.className = "bag-line";
    line.innerHTML = `
      <div class="mini-swatch" style="--item-color:${item.color}">${item.productImage ? `<img src="${item.productImage}" alt="">` : ""}</div>
      <div><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.subcategory)} / ${escapeHtml(item.material)}</span></div>
      <button type="button" aria-label="移出">×</button>
    `;
    line.querySelector("button").addEventListener("click", () => toggleBag(item.id));
    container.append(line);
  });
}

async function checkoutLook(event) {
  event.preventDefault();
  if (!state.bag.length) {
    showToast("先把要穿的单品加入今日衣单");
    return;
  }
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const date = form.get("date");
  const scene = form.get("scene");
  if (!date || !scene) {
    showToast("请先补全日期和场景");
    return;
  }
  let photo = "";
  try {
    photo = await imageFileToDataUrl(form.get("photo"), 1200);
  } catch (error) {
    showToast("图片读取失败，请重新选择照片");
    return;
  }
  const lookId = id();
  state.looks.unshift({
    id: lookId,
    date,
    scene,
    note: form.get("note").trim(),
    title: "今日 Look",
    body: "",
    photo,
    itemIds: [...state.bag],
  });
  state.bag = [];
  formElement.reset();
  resetFileFields(formElement);
  $("#lookDate").value = today();
  $("#bagDialog").close();
  document.activeElement?.blur();
  setView("diary", { scroll: false });
  renderAll();
  showToast("今日 Look 已入档 +1");
  scrollToLook(lookId);
}

function renderDiary() {
  const list = $("#diaryList");
  list.innerHTML = "";
  if (!state.looks.length) {
    list.innerHTML = '<div class="empty">还没有完成过今日 Look。</div>';
    return;
  }
  state.looks.forEach((look) => {
    const names = look.itemIds
      .map((itemId) => state.items.find((item) => item.id === itemId)?.name)
      .filter(Boolean);
    const thought = (look.body || look.note || "").trim();
    const isLongThought = thought.length > 42;
    const entry = document.createElement("article");
    entry.className = "diary-entry";
    entry.dataset.lookId = look.id;
    entry.innerHTML = `
      <header>
        <div>
          <h3>${escapeHtml(look.title || defaultLookTitle(look.scene))}</h3>
          <span>${escapeHtml(formatDate(look.date))} · ${escapeHtml(look.scene)}</span>
        </div>
        <button class="diary-more-button" type="button" aria-label="管理这条穿搭日记">···</button>
      </header>
      ${names.length ? `<div class="tag-row">${names.map((name) => `<span class="tag">${escapeHtml(name)}</span>`).join("")}</div>` : ""}
      ${
        look.photo
          ? `<button class="diary-photo-frame" type="button" aria-label="查看完整穿搭照片"><img class="diary-photo" src="${look.photo}" alt="${escapeHtml(look.title || "穿搭照片")}" /></button>`
          : ""
      }
      ${
        thought
          ? `<div class="diary-note-wrap">
              <p class="diary-note ${isLongThought ? "is-collapsed" : ""}">${escapeHtml(thought)}</p>
              ${
                isLongThought
                  ? '<button class="diary-note-toggle" type="button" aria-label="展开穿搭想法" aria-expanded="false">⌄</button>'
                  : ""
              }
            </div>`
          : ""
      }
    `;
    const toggle = entry.querySelector(".diary-note-toggle");
    toggle?.addEventListener("click", () => {
      const note = entry.querySelector(".diary-note");
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      note.classList.toggle("is-collapsed", expanded);
      toggle.textContent = expanded ? "⌄" : "⌃";
      toggle.setAttribute("aria-expanded", String(!expanded));
      toggle.setAttribute("aria-label", expanded ? "展开穿搭想法" : "收起穿搭想法");
    });
    entry.querySelector(".diary-more-button").addEventListener("click", () => openLookActions(look.id));
    entry.querySelector(".diary-photo-frame")?.addEventListener("click", () => openImagePreview(look.photo));
    list.append(entry);
  });
}

function openImagePreview(src) {
  if (!src) return;
  $("#imagePreview").src = src;
  $("#imagePreviewDialog").showModal();
}

function scrollToLook(lookId) {
  document.activeElement?.blur();
  const findEntry = () => [...document.querySelectorAll(".diary-entry")].find((entry) => entry.dataset.lookId === lookId);
  const scroll = () => {
    const entry = findEntry();
    if (!entry) return;
    entry.scrollIntoView({ behavior: "auto", block: "start" });
    const top = entry.getBoundingClientRect().top + window.scrollY - 70;
    document.scrollingElement?.scrollTo({ top: Math.max(0, top), behavior: "auto" });
  };
  requestAnimationFrame(() => {
    scroll();
    [80, 240, 520, 900, 1400].forEach((delay) => setTimeout(scroll, delay));
  });
}

function openLookActions(lookId) {
  activeLookId = lookId;
  $("#lookActionDialog").showModal();
}

function openEditLook() {
  const look = state.looks.find((entry) => entry.id === activeLookId);
  if (!look) return;
  const form = $("#lookEditForm");
  form.elements.id.value = look.id;
  form.elements.date.value = look.date || today();
  form.elements.scene.value = look.scene || "通勤";
  form.elements.title.value = look.title || defaultLookTitle(look.scene);
  form.elements.body.value = (look.body || look.note || "").trim();
  $("#lookActionDialog").close();
  $("#lookEditDialog").showModal();
}

async function saveEditedLook(event) {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const lookId = form.get("id");
  const existing = state.looks.find((look) => look.id === lookId);
  if (!existing) return;
  let photo = existing.photo || "";
  try {
    photo = (await imageFileToDataUrl(form.get("photo"), 1200)) || photo;
  } catch (error) {
    showToast("图片读取失败，请重新选择照片");
    return;
  }
  const scene = form.get("scene");
  state.looks = state.looks.map((look) =>
    look.id === lookId
      ? {
          ...look,
          date: form.get("date"),
          scene,
          title: form.get("title").trim() || defaultLookTitle(scene),
          body: form.get("body").trim(),
          note: "",
          photo,
        }
      : look,
  );
  formElement.reset();
  resetFileFields(formElement);
  $("#lookEditDialog").close();
  renderAll();
  setView("diary");
  showToast("穿搭日记已更新");
}

function deleteLook() {
  const look = state.looks.find((entry) => entry.id === activeLookId);
  if (!look) return;
  if (!confirm("删除这条穿搭记录？相关单品的复穿次数也会减少。")) return;
  state.looks = state.looks.filter((entry) => entry.id !== activeLookId);
  activeLookId = "";
  $("#lookActionDialog").close();
  $("#lookEditDialog").close();
  renderAll();
  setView("diary");
  showToast("穿搭日记已删除");
}

function renderInsights() {
  const totalWears = state.items.reduce((sum, item) => sum + wearCount(item.id), 0);
  const idleCount = state.items.filter((item) => wearCount(item.id) === 0).length;
  const top = [...state.items].sort((a, b) => wearCount(b.id) - wearCount(a.id))[0];
  const score = state.items.length ? Math.round(((state.items.length - idleCount) / state.items.length) * 100) : 0;

  $("#insightGrid").innerHTML = `
    <div class="insight"><span>衣物资产</span><strong>${state.items.length} 件</strong><p>你已加入反向商店的单品数。</p></div>
    <div class="insight"><span>总复穿次数</span><strong>${totalWears} 次</strong><p>已有单品在穿搭记录中被使用的总次数。</p></div>
    <div class="insight"><span>闲置单品</span><strong>${idleCount} 件</strong><p>还没有出现在穿搭记录里的单品。</p></div>
    <div class="insight"><span>长效指数</span><strong>${score}%</strong><p>衣橱被真正使用的比例。</p></div>
  `;

  const ranking = $("#wearRanking");
  ranking.innerHTML = "";
  if (!state.items.length) {
    ranking.innerHTML = '<div class="empty">添加单品后生成排行。</div>';
    $("#reportPanels").innerHTML = "";
    return;
  }
  [...state.items]
    .sort((a, b) => wearCount(b.id) - wearCount(a.id))
    .slice(0, 8)
    .forEach((item) => {
      const row = document.createElement("div");
      row.className = "rank-item";
      row.innerHTML = `<div><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.subcategory)} / ${costPerWear(item)}</span></div><strong class="rank-count">${wearCount(item.id)} 次</strong>`;
      ranking.append(row);
    });

  renderReportPanels();
  if (top && wearCount(top.id) > 0) document.title = `反向商店 - 高频：${top.name}`;
}

function renderReportPanels() {
  const panels = $("#reportPanels");
  const idleItems = state.items.filter((item) => wearCount(item.id) === 0).slice(0, 4);
  const colorSummary = summarizeBy("color", 3, colorName);
  const sceneSummary = summarizeBy("scene", 3);
  const lowWearDepartments = Object.entries(
    state.items.reduce((acc, item) => {
      acc[item.department] = acc[item.department] || { total: 0, wears: 0 };
      acc[item.department].total += 1;
      acc[item.department].wears += wearCount(item.id);
      return acc;
    }, {}),
  )
    .filter(([, value]) => value.total >= 2 && value.wears <= value.total)
    .map(([department]) => department)
    .slice(0, 2);

  const advice = lowWearDepartments.length
    ? { signal: "暂缓购买", text: `先暂停购买${lowWearDepartments.join("、")}，把已有单品重新搭配一次。` }
    : { signal: "先搭再买", text: "购买前，先确认它能和至少 3 件已有单品搭配。" };
  const styleSignal = colorSummary && sceneSummary ? `${colorSummary} · ${sceneSummary}` : "待生成";

  panels.innerHTML = `
    <section class="report-panel report-row">
      <div><h3>闲置提醒</h3><p>${idleItems.length ? `先复穿：${idleItems.map((item) => escapeHtml(item.name)).join("、")}` : "当前衣橱都有被穿到。"}</p></div>
      <strong>${idleItems.length} 件</strong>
    </section>
    <section class="report-panel report-row">
      <div><h3>风格关键词</h3><p>${colorSummary && sceneSummary ? "你的高频颜色和使用场景正在浮现。" : "多记录几次穿搭后，会形成你的真实风格。"}</p></div>
      <strong>${escapeHtml(styleSignal)}</strong>
    </section>
    <section class="report-panel report-row">
      <div><h3>下次购买建议</h3><p>${escapeHtml(advice.text)}</p></div>
      <strong>${escapeHtml(advice.signal)}</strong>
    </section>
  `;
}

function summarizeBy(key, limit, formatter = (value) => value) {
  return Object.entries(
    state.items.reduce((acc, item) => {
      const value = item[key] || "未记录";
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name]) => formatter(name))
    .join(" / ");
}

function setView(view, options = {}) {
  const { scroll = true } = options;
  if (view === "bag") {
    $("#bagDialog").showModal();
    return;
  }
  $(".app").dataset.activeView = view;
  $(".hero").hidden = view !== "shop";
  $$(".view").forEach((panel) => panel.classList.toggle("active", panel.dataset.view === view));
  updateNav(view);
  if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
}

function showCategory(department, subcategory) {
  state.filter.department = department || "全部";
  state.filter.subcategory = subcategory || "全部";
  menuDepartment = state.filter.department !== "全部" ? state.filter.department : "";
  setView("shop", { scroll: false });
  renderAll();
  setView("shop", { scroll: false });
  requestAnimationFrame(() => {
    setView("shop", { scroll: false });
    $("#shopView")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function selectCategoryFromMenu(department, subcategory) {
  const dialog = $("#categoryDialog");
  if (dialog?.open) dialog.close();
  showCategory(department, subcategory);
}

function updateNav(activeView) {
  const visible = activeView || document.querySelector(".view.active")?.dataset.view || "shop";
  $$("[data-view-link]").forEach((button) => {
    button.classList.toggle("active", button.dataset.viewLink === visible);
  });
}

async function addItem(event) {
  event?.preventDefault();
  if (isAddingItem) return;
  const formElement = $("#itemForm");
  if (!formElement.reportValidity()) return;
  isAddingItem = true;
  try {
    const form = new FormData(formElement);
    const productImage = await imageFileToCoverDataUrl(form.get("productImage"), 900, 1200);
    const modelImage = await imageFileToDataUrl(form.get("modelImage"), 1100);
    const newItem = {
      id: id(),
      name: form.get("name").trim(),
      department: form.get("department"),
      subcategory: form.get("subcategory"),
      season: form.get("season"),
      color: form.get("color"),
      material: form.get("material"),
      price: Number(form.get("price")) || 0,
      scene: form.get("scene"),
      note: form.get("note").trim(),
      productImage,
      modelImage,
      createdAt: new Date().toISOString(),
    };
    state.items.unshift(newItem);
    formElement.reset();
    resetFileFields(formElement);
    populateFormTaxonomy();
    setColorField(formElement, colorOptions[0][1]);
    showCategory(newItem.department, newItem.subcategory);
    showToast("已加入反向商店");
  } finally {
    isAddingItem = false;
  }
}

function colorName(hex) {
  const value = hex.replace("#", "");
  if (value.length !== 6) return "未识别";
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2 / 255;
  const delta = max - min;

  if (lightness > 0.9) return "白色";
  if (lightness < 0.12) return "黑色";
  if (delta < 18) return lightness > 0.62 ? "灰白色" : lightness > 0.35 ? "灰色" : "深灰色";
  if (red > 170 && green > 130 && blue < 110) return lightness > 0.68 ? "米色" : "棕色";
  if (red > 170 && green < 110 && blue < 110) return "红色";
  if (red > 190 && green > 100 && blue < 90) return "橙色";
  if (red > 170 && green > 160 && blue < 100) return "黄色";
  if (green >= red && green >= blue) return blue > 120 ? "青绿色" : "绿色";
  if (blue >= red && blue >= green) return red > 130 ? "紫色" : "蓝色";
  if (red >= green && blue >= green) return "粉紫色";
  return "混合色";
}

async function publishJournal(event) {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const date = form.get("date");
  const scene = form.get("scene");
  if (!date || !scene) {
    showToast("请先补全日期和场景");
    return;
  }
  let photo = "";
  try {
    photo = await imageFileToDataUrl(form.get("photo"), 1200);
  } catch (error) {
    showToast("图片读取失败，请重新选择照片");
    return;
  }
  const lookId = id();
  state.looks.unshift({
    id: lookId,
    date,
    scene,
    title: form.get("title").trim() || defaultLookTitle(scene),
    body: form.get("body").trim(),
    note: "",
    photo,
    itemIds: [],
  });
  formElement.reset();
  resetFileFields(formElement);
  $("#journalDate").value = today();
  document.activeElement?.blur();
  setView("diary", { scroll: false });
  renderAll();
  showToast("已发布到穿搭日记");
  scrollToLook(lookId);
}

function defaultLookTitle(scene) {
  return scene ? `${scene} Look` : "今日 Look";
}

function formatDate(value) {
  if (!value) return "";
  return value.replaceAll("-", "/");
}

async function updateHeroImage(event) {
  const image = await imageFileToDataUrl(event.target.files[0], 1600);
  if (!image) return;
  state.heroImage = image;
  event.target.value = "";
  renderAll();
  $("#heroDialog").close();
  showToast("首页背景已更新");
}

function clearHeroImage() {
  state.heroImage = "";
  renderAll();
  $("#heroDialog").close();
  showToast("首页背景已清除");
}

function imageFileToDataUrl(file, maxSize) {
  if (!file || !file.size) return Promise.resolve("");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function imageFileToCoverDataUrl(file, targetWidth, targetHeight) {
  if (!file || !file.size) return Promise.resolve("");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const sourceRatio = image.width / image.height;
        const targetRatio = targetWidth / targetHeight;
        let sourceWidth = image.width;
        let sourceHeight = image.height;
        let sourceX = 0;
        let sourceY = 0;
        if (sourceRatio > targetRatio) {
          sourceWidth = image.height * targetRatio;
          sourceX = (image.width - sourceWidth) / 2;
        } else {
          sourceHeight = image.width / targetRatio;
          sourceY = (image.height - sourceHeight) / 2;
        }
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const context = canvas.getContext("2d");
        context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function populateFormTaxonomy() {
  populateDepartmentSelect($("#departmentInput"));
  updateSubcategoryInput();
}

function populateDepartmentSelect(select, selected = "打底") {
  select.innerHTML = Object.keys(taxonomy)
    .map((department) => `<option ${department === selected ? "selected" : ""}>${department}</option>`)
    .join("");
}

function updateSubcategoryInput() {
  const department = $("#departmentInput").value || "打底";
  updateSubcategorySelect($("#subcategoryInput"), department);
}

function updateEditSubcategoryInput() {
  const department = $("#editDepartmentInput").value || "打底";
  updateSubcategorySelect($("#editSubcategoryInput"), department);
}

function updateSubcategorySelect(select, department, selected = "") {
  select.innerHTML = taxonomy[department]
    .map((subcategory) => `<option ${subcategory === selected ? "selected" : ""}>${subcategory}</option>`)
    .join("");
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

function updateFileField(input) {
  const field = input.closest(".file-field");
  const status = field?.querySelector(".file-status");
  if (!status) return;
  status.textContent = input.files?.length ? "已选择照片" : "";
}

function resetFileFields(scope = document) {
  scope.querySelectorAll?.('input[type="file"]').forEach(updateFileField);
}

function sampleImage(title, color, kind = "product") {
  const ink = colorName(color) === "黑色" ? "#f4f1ea" : "#111111";
  const model = kind === "model";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200">
      <rect width="900" height="1200" fill="#f2f1ee"/>
      <rect x="70" y="70" width="760" height="1060" fill="#ffffff"/>
      ${
        model
          ? `<circle cx="450" cy="210" r="70" fill="#d8a47f"/>
             <path d="M350 330h200l75 360H275l75-360Z" fill="${color}"/>
             <path d="M330 690h92v300h-92zM478 690h92v300h-92z" fill="#242424"/>
             <path d="M300 1010h140v38H300zM460 1010h140v38H460z" fill="#111111"/>`
          : `<path d="M310 250h280l70 118-78 54v420H318V422l-78-54 70-118Z" fill="${color}"/>
             <path d="M318 842h264" stroke="rgba(0,0,0,.18)" stroke-width="18"/>`
      }
      <text x="450" y="1040" text-anchor="middle" font-size="46" font-family="Arial, sans-serif" font-weight="700" fill="${ink}">${title}</text>
      <text x="450" y="1095" text-anchor="middle" font-size="24" font-family="Arial, sans-serif" fill="#777">Reverse Store Sample</text>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function seedItems() {
  if (state.items.length && !confirm("添加一组反向商店示例单品？")) return;
  const samples = [
    ["心形刺绣白 T 恤", "打底", "T恤", "夏", "#f4eff3", "棉", 390, "通勤", "干净但有一点锋利，适合用来平衡深色下装。"],
    ["灰色羊毛针织衫", "中间层", "针织", "秋", "#8b8a84", "羊毛", 620, "通勤", "可以单穿，也适合夹在外套里做温和过渡。"],
    ["鼠尾草冲锋衣", "外套", "冲锋衣", "春", "#7b8a72", "混纺", 820, "旅行", "轻薄、防风，适合春秋和户外场景。"],
    ["黑色直筒西裤", "下装", "长裤", "四季", "#202020", "羊毛", 680, "通勤", "核心单品，几乎可以接住所有上装。"],
    ["原色牛仔长裤", "下装", "长裤", "四季", "#36566f", "牛仔", 560, "居家", "松弛的基础单品，适合复穿。"],
    ["黑色乐福鞋", "鞋履", "休闲鞋", "四季", "#151515", "皮革", 990, "通勤", "把休闲搭配拉回整洁。"],
    ["帆布运动包", "包袋", "运动包", "四季", "#ded3bd", "棉", 180, "健身", "容量大，适合运动、旅行和轻松场景。"],
    ["银色细耳环", "配饰", "饰品", "四季", "#c7c7c7", "混纺", 260, "正式", "小面积提亮，不抢衣服。"],
    ["黑色连体泳衣", "运动", "游泳", "夏", "#111111", "混纺", 320, "运动", "夏季游泳和度假场景的基础单品。"],
    ["驼色羊毛大衣", "外套", "大衣", "冬", "#ad8057", "羊毛", 1680, "正式", "冬季主视觉单品，建议搭配低饱和内搭。"],
  ];
  state.items.push(
    ...samples.map(([name, department, subcategory, season, color, material, price, scene, note]) => ({
      id: id(),
      name,
      department,
      subcategory,
      season,
      color,
      material,
      price,
      scene,
      note,
      productImage: sampleImage(subcategory, color, "product"),
      modelImage: sampleImage(subcategory, color, "model"),
      createdAt: new Date().toISOString(),
    })),
  );
  renderAll();
}

function bindEvents() {
  $$(".tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.filter.department = button.dataset.department;
      state.filter.subcategory = "全部";
      $$(".tab").forEach((tab) => tab.classList.remove("active"));
      button.classList.add("active");
      renderAll();
    });
  });

  $$("[data-view-link]").forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.viewLink));
  });

  $("#openBagButton").addEventListener("click", () => setView("bag"));
  $("#menuButton").addEventListener("click", () => {
    menuDepartment = "";
    renderCategoryMenu();
    $("#categoryDialog").showModal();
  });
  $("#seedButton")?.addEventListener("click", seedItems);
  $("#editHeroButton").addEventListener("click", () => $("#heroDialog").showModal());
  $("#heroImageInput").addEventListener("change", updateHeroImage);
  $("#clearHeroImage").addEventListener("click", clearHeroImage);
  $$('input[type="file"]').forEach((input) => {
    updateFileField(input);
    input.addEventListener("change", () => updateFileField(input));
  });
  $("#itemForm").addEventListener("submit", addItem);
  $("#addItemButton").addEventListener("click", addItem);
  $("#editForm").addEventListener("submit", saveEditedItem);
  $("#journalForm").addEventListener("submit", publishJournal);
  $("#lookForm").addEventListener("submit", checkoutLook);
  $("#lookEditForm").addEventListener("submit", saveEditedLook);
  $("#openEditLook").addEventListener("click", openEditLook);
  $("#deleteLook").addEventListener("click", deleteLook);
  $("#departmentInput").addEventListener("change", updateSubcategoryInput);
  $("#editDepartmentInput").addEventListener("change", updateEditSubcategoryInput);
  $("#editClearProductImage").addEventListener("click", () => {
    const itemId = $("#editForm").elements.id.value;
    clearItemImage(itemId, "productImage");
  });
  $("#editClearModelImage").addEventListener("click", () => {
    const itemId = $("#editForm").elements.id.value;
    clearItemImage(itemId, "modelImage");
  });
  $("#editDeleteItem").addEventListener("click", () => deleteItem($("#editForm").elements.id.value));
  $("[data-close-detail]").addEventListener("click", () => $("#detailDialog").close());
  $("[data-close-edit]").addEventListener("click", () => $("#editDialog").close());
  $("[data-close-hero]").addEventListener("click", () => $("#heroDialog").close());
  $("[data-close-category]").addEventListener("click", () => $("#categoryDialog").close());
  $("[data-close-look-action]").addEventListener("click", () => $("#lookActionDialog").close());
  $("[data-close-look-edit]").addEventListener("click", () => $("#lookEditDialog").close());
  $("[data-close-image-preview]").addEventListener("click", () => $("#imagePreviewDialog").close());
  $("[data-close-bag]").addEventListener("click", () => {
    $("#bagDialog").close();
    updateNav();
  });
}

function init() {
  populateFormTaxonomy();
  renderColorFields();
  $("#lookDate").value = today();
  $("#journalDate").value = today();
  bindEvents();
  renderAll();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

init();

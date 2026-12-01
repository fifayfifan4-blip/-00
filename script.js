const LOCAL_IMAGE = "./background.png";
const LOCAL_IMAGE_FALLBACK = "./background.png.png";

let cart = JSON.parse(localStorage.getItem("cushyCart") || "[]");

const defaultProducts = [
  { name: "คุชชั่นโกลว์พิ้งก์", description: "คุชชั่นงานผิว", shadeNumber: "01", skinTone: "ผิวขาว", price: 99, image: LOCAL_IMAGE, images: [LOCAL_IMAGE], alt: "คุชชั่นโกลว์พิ้งก์ เบอร์ 01 ผิวขาว" },
  { name: "คุชชั่นซอฟต์เบจ", description: "คุชชั่นลุคธรรมชาติ", shadeNumber: "02", skinTone: "ผิวสองสี", price: 129, image: LOCAL_IMAGE, images: [LOCAL_IMAGE], alt: "คุชชั่นซอฟต์เบจ เบอร์ 02 ผิวสองสี" },
  { name: "คุชชั่นมินิน่ารัก", description: "ไซซ์มินิ พกพาง่าย", shadeNumber: "03", skinTone: "ผิวแทน", price: 79, image: LOCAL_IMAGE, images: [LOCAL_IMAGE], alt: "คุชชั่นมินิน่ารัก เบอร์ 03 ผิวแทน" }
];

let products = JSON.parse(localStorage.getItem("cushyProducts") || "null") || defaultProducts;

function normalizeProductImages(savedProducts) {
  if (!Array.isArray(savedProducts)) return defaultProducts;

  return savedProducts.map(product => {
    const productImages = Array.isArray(product.images) ? product.images : [];
    const cleanedImages = productImages
      .filter(image => typeof image === "string" && image)
      .map(image => image.includes("placehold.co") ? LOCAL_IMAGE : image);

    const image = cleanedImages[0] || (typeof product.image === "string" && !product.image.includes("placehold.co") ? product.image : LOCAL_IMAGE);

    return {
      ...product,
      image,
      images: cleanedImages.length ? cleanedImages : [image]
    };
  });
}

const PRODUCT_DB_NAME = "CushyBeautyDB";
const PRODUCT_STORE = "products";

function openProductDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PRODUCT_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PRODUCT_STORE)) {
        database.createObjectStore(PRODUCT_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveProductsToDatabase() {
  const database = await openProductDatabase();

  await new Promise((resolve, reject) => {
    const transaction = database.transaction(PRODUCT_STORE, "readwrite");
    const store = transaction.objectStore(PRODUCT_STORE);
    store.put({ id: "productList", items: products });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });

  database.close();
}

async function loadProductsFromDatabase() {
  try {
    const database = await openProductDatabase();

    const savedProducts = await new Promise((resolve, reject) => {
      const transaction = database.transaction(PRODUCT_STORE, "readonly");
      const request = transaction.objectStore(PRODUCT_STORE).get("productList");
      request.onsuccess = () => resolve(request.result?.items || null);
      request.onerror = () => reject(request.error);
    });

    database.close();

    if (savedProducts) {
      products = savedProducts;
    }
  } catch (error) {
    console.warn("ไม่สามารถโหลดข้อมูลสินค้าใน IndexedDB ได้", error);
  }

  products = normalizeProductImages(products);
  localStorage.setItem("cushyProducts", JSON.stringify(products));

  renderProducts();
}

async function persistProducts() {
  try {
    await saveProductsToDatabase();
  } catch (error) {
    console.warn("IndexedDB ไม่พร้อมใช้งาน กำลังใช้ Local Storage", error);
  }

  try {
    localStorage.setItem("cushyProducts", JSON.stringify(products));
  } catch (error) {
    console.warn("รูปภาพมีขนาดใหญ่เกินพื้นที่สำรองข้อมูลของเบราว์เซอร์", error);
  }
}

loadProductsFromDatabase();
renderCart();

function addCart(name, price) {
  cart.push({
    name: name,
    price: price
  });

  localStorage.setItem("cushyCart", JSON.stringify(cart));
  renderCart();
  alert("เพิ่มสินค้าเรียบร้อยแล้ว 💗");
}

function renderCart() {
  const items = document.getElementById("cartItems");
  const totalElement = document.getElementById("total");
  if (!items || !totalElement) return;

  let total = 0;
  items.innerHTML = "";

  cart.forEach((item, index) => {
    total += item.price;

    items.innerHTML += `
      <p>
        ${item.name} - ${item.price} บาท
        <button onclick="removeItem(${index})">ลบ</button>
      </p>
    `;
  });

  if (cart.length === 0) {
    items.innerHTML = "ยังไม่มีสินค้า";
  }

  totalElement.innerText = total;
}

function removeItem(index) {
  cart.splice(index, 1);
  localStorage.setItem("cushyCart", JSON.stringify(cart));
  renderCart();
}

function checkout() {
  if (cart.length === 0) {
    alert("กรุณาเลือกสินค้าก่อนนะคะ 💗");
    return;
  }

  let message = "รายการสั่งซื้อ Flora Skin\n";
  let total = 0;

  cart.forEach(item => {
    message += item.name + " - " + item.price + " บาท\n";
    total += item.price;
  });

  message += "\nรวมทั้งหมด " + total + " บาท";

  const order = {
    date: new Date().toLocaleString("th-TH"),
    items: cart.map(item => ({ name: item.name, price: item.price })),
    total: total
  };

  orders.unshift(order);
  localStorage.setItem("cushyOrders", JSON.stringify(orders));

  cart = [];
  localStorage.setItem("cushyCart", JSON.stringify(cart));
  renderCart();
  alert(message + "\nกรุณาติดต่อร้านเพื่อยืนยันคำสั่งซื้อ");
}

let orders = JSON.parse(localStorage.getItem("cushyOrders") || "[]");

const ADMIN_PASSWORD = "0950905099";

function adminLogin(event) {
  if (event) event.preventDefault();

  const passwordInput = document.getElementById("adminPassword");
  if (!passwordInput) return;

  const password = passwordInput.value.trim();

  if (password === ADMIN_PASSWORD) {
    sessionStorage.setItem("cushyAdminLoggedIn", "true");
    document.getElementById("adminLogin").hidden = true;
    document.getElementById("adminPanel").hidden = false;
    passwordInput.value = "";
    renderOrders();
    renderAdminProducts();
  } else {
    alert("รหัสผ่านไม่ถูกต้อง กรุณากรอก 0950905099");
    passwordInput.select();
  }
}

function adminLogout() {
  sessionStorage.removeItem("cushyAdminLoggedIn");
  document.getElementById("adminLogin").hidden = false;
  document.getElementById("adminPanel").hidden = true;
}

function restoreAdminSession() {
  if (sessionStorage.getItem("cushyAdminLoggedIn") !== "true") return;

  const login = document.getElementById("adminLogin");
  const panel = document.getElementById("adminPanel");
  if (!login || !panel) return;

  login.hidden = true;
  panel.hidden = false;
  renderOrders();
  renderAdminProducts();
}

document.addEventListener("DOMContentLoaded", restoreAdminSession);

function renderOrders() {
  const orderList = document.getElementById("orderList");

  if (orders.length === 0) {
    orderList.innerHTML = "<p class=\"empty-orders\">ยังไม่มีคำสั่งซื้อ</p>";
    return;
  }

  orderList.innerHTML = orders.map((order, orderIndex) => `
    <article class="order-card">
      <div class="order-title">
        <strong>คำสั่งซื้อที่ ${orders.length - orderIndex}</strong>
        <span>${order.date}</span>
      </div>
      ${order.items.map(item => `
        <p>${item.name} - ${item.price} บาท</p>
      `).join("")}
      <p class="order-total">รวม ${order.total} บาท</p>
      <button onclick="deleteOrder(${orderIndex})">ลบคำสั่งซื้อ</button>
    </article>
  `).join("");
}

function deleteOrder(orderIndex) {
  if (!confirm("ต้องการลบคำสั่งซื้อนี้หรือไม่?")) return;
  orders.splice(orderIndex, 1);
  localStorage.setItem("cushyOrders", JSON.stringify(orders));
  renderOrders();
}

function renderProducts() {
  const productList = document.querySelector(".product-list");
  if (!productList) return;

  productList.innerHTML = products.map((product, index) => `
    <div class="product">
      <div class="product-gallery">
        ${(product.images?.length ? product.images : [product.image]).map((image, imageIndex) => `
          <img src="${image}" alt="${product.alt || product.name} รูปที่ ${imageIndex + 1}" onerror="this.onerror=null;this.src='${LOCAL_IMAGE_FALLBACK}'" onclick="openImage('${image.replace(/'/g, "\\'")}')">
        `).join("")}
      </div>
      <h3>${product.name}</h3>
      <p>เบอร์ ${product.shadeNumber || "-"}</p>
      <p>${product.skinTone || "ไม่ระบุโทนผิว"}</p>
      <p>${product.description}</p>
      <p class="price">฿${product.price}</p>
      <button onclick="addCart('${product.name.replace(/'/g, "\\'")}${product.shadeNumber ? ` เบอร์ ${product.shadeNumber}` : ""}',${product.price})">เพิ่มลงตะกร้า</button>
    </div>
  `).join("");
}

function openImage(image) {
  const modal = document.getElementById("imageModal");
  const preview = document.getElementById("modalImage");
  preview.src = image;
  modal.hidden = false;
}

function closeImage() {
  document.getElementById("imageModal").hidden = true;
}

function renderAdminProducts() {
  const adminProducts = document.getElementById("adminProducts");
  if (!adminProducts) return;

  adminProducts.innerHTML = `
    <div class="admin-add-product">
      <h5>เพิ่มสินค้าใหม่</h5>
      <div class="admin-product-fields">
        <label>ชื่อสินค้า</label>
        <input id="newProductName" placeholder="ชื่อสินค้า">
        <label>เบอร์คุชชั่น</label>
        <select id="newProductShade">
          <option value="01">01</option>
          <option value="02">02</option>
          <option value="03">03</option>
        </select>
        <label>โทนผิว</label>
        <select id="newProductTone">
          <option value="ผิวขาว">ผิวขาว</option>
          <option value="ผิวสองสี">ผิวสองสี</option>
          <option value="ผิวแทน">ผิวแทน</option>
        </select>
        <label>คำอธิบาย</label>
        <input id="newProductDescription" placeholder="คำอธิบายสินค้า">
        <label>ราคา</label>
        <input id="newProductPrice" type="number" min="0" placeholder="ราคา">
        <label>ลิงก์รูปภาพ</label>
        <input id="newProductImage" placeholder="https://...">
        <label>หรืออัปโหลดรูปภาพ</label>
        <input id="newProductFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/heic,image/heif" multiple onchange="previewNewProductImages()">
        <div id="newProductPreview" class="upload-preview"></div>
        <small class="upload-note">เลือกได้สูงสุด 8 รูป แต่ละรูปไม่เกิน 10 MB ระบบจะปรับขนาดรูปอัตโนมัติ</small>
        <button onclick="addProduct()">เพิ่มสินค้า</button>
      </div>
    </div>
  ` + products.map((product, index) => `
    <div class="admin-product">
      <img src="${product.image}" alt="${product.name}">
      <div class="admin-product-fields">
        <label>ชื่อสินค้า</label>
        <input id="productName${index}" value="${product.name}">
        <label>เบอร์คุชชั่น</label>
        <select id="productShade${index}">
          ${["01", "02", "03"].map(number => `<option value="${number}" ${(product.shadeNumber || "") === number ? "selected" : ""}>${number}</option>`).join("")}
        </select>
        <label>โทนผิว</label>
        <select id="productTone${index}">
          ${["ผิวขาว", "ผิวสองสี", "ผิวแทน"].map(tone => `<option value="${tone}" ${(product.skinTone || "") === tone ? "selected" : ""}>${tone}</option>`).join("")}
        </select>
        <label>คำอธิบาย</label>
        <input id="productDescription${index}" value="${product.description}">
        <label>ราคา</label>
        <input id="productPrice${index}" type="number" min="0" value="${product.price}">
        <label>ลิงก์รูปภาพ</label>
        <input id="productImage${index}" value="${product.image}">
        <label>หรืออัปโหลดรูปภาพจากเครื่อง</label>
        <input id="productFile${index}" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/heic,image/heif" multiple onchange="previewEditProductImages(${index})">
        <div id="productPreview${index}" class="upload-preview"></div>
        <small class="upload-note">เลือกได้สูงสุด 8 รูป แต่ละรูปไม่เกิน 10 MB ระบบจะปรับขนาดรูปอัตโนมัติ</small>
        <div class="admin-product-actions">
          <button onclick="saveProduct(${index})">บันทึกข้อมูลสินค้า</button>
          <button class="delete-button" onclick="deleteProduct(${index})">ลบสินค้า</button>
        </div>
      </div>
    </div>
  `).join("");
}

async function addProduct() {
  const name = document.getElementById("newProductName").value.trim();
  const shadeNumber = document.getElementById("newProductShade").value;
  const skinTone = document.getElementById("newProductTone").value;
  const description = document.getElementById("newProductDescription").value.trim();
  const price = Number(document.getElementById("newProductPrice").value);
  const imageInput = document.getElementById("newProductImage").value.trim();
  const fileInput = document.getElementById("newProductFile");

  if (!name || !description || (!imageInput && !fileInput.files.length) || price < 0 || !Number.isFinite(price)) {
    alert("กรุณากรอกข้อมูลสินค้าและรูปภาพให้ครบถ้วน");
    return;
  }

  try {
    let images = imageInput ? [imageInput] : [];

    if (fileInput.files.length) {
      images = await readImageFiles(fileInput.files);
    }

    if (images.length === 0) throw new Error("ไม่พบรูปภาพที่สามารถใช้งานได้");

    products.push({ name, description, shadeNumber, skinTone, price, image: images[0], images, alt: `${name} เบอร์ ${shadeNumber} ${skinTone}` });
    await persistProducts();
    renderProducts();
    renderAdminProducts();
    alert("เพิ่มสินค้าและรูปภาพเรียบร้อยแล้ว");
  } catch (error) {
    alert(error.message || "ไม่สามารถประมวลผลรูปภาพได้");
  }
}

async function saveProduct(index) {
  const name = document.getElementById(`productName${index}`).value.trim();
  const description = document.getElementById(`productDescription${index}`).value.trim();
  const shadeNumber = document.getElementById(`productShade${index}`).value;
  const skinTone = document.getElementById(`productTone${index}`).value;
  const price = Number(document.getElementById(`productPrice${index}`).value);
  const imageInput = document.getElementById(`productImage${index}`);
  const fileInput = document.getElementById(`productFile${index}`);
  let image = imageInput.value.trim();

  if (!name || !description || (!image && !fileInput.files.length) || price < 0 || !Number.isFinite(price)) {
    alert("กรุณากรอกข้อมูลสินค้าให้ครบถ้วน");
    return;
  }

  try {
    let images = image ? [image] : [];

    if (fileInput.files.length) {
      images = await readImageFiles(fileInput.files);
    }

    products[index] = { name, description, shadeNumber, skinTone, price, image: images[0], images, alt: `${name} เบอร์ ${shadeNumber} ${skinTone}` };
    await persistProducts();
    renderProducts();
    renderAdminProducts();
    alert("บันทึกข้อมูลสินค้าและรูปภาพเรียบร้อยแล้ว");
  } catch (error) {
    alert(error.message || "ไม่สามารถประมวลผลรูปภาพได้");
  }
}

function deleteProduct(index) {
  if (!confirm("ต้องการลบสินค้านี้หรือไม่?")) return;
  products.splice(index, 1);
  persistProducts().then(() => {
    renderProducts();
    renderAdminProducts();
  });
}

function readAndCompressImage(file, maxWidth = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.onerror = reject;
      image.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function readImageFiles(fileList) {
  const files = Array.from(fileList).slice(0, 8);
  const images = [];

  for (const file of files) {
    const isImage = file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);
    if (!isImage) continue;
    if (file.size > 10 * 1024 * 1024) {
      throw new Error(`รูปภาพ "${file.name}" ใหญ่เกิน 10 MB`);
    }

    try {
      images.push(await readAndCompressImage(file));
    } catch (error) {
      throw new Error(`ไม่สามารถอ่านรูป "${file.name}" ได้ กรุณาลองแปลงเป็น JPG หรือ PNG`);
    }
  }

  return images;
}

function previewNewProductImages() {
  previewImageFiles("newProductFile", "newProductPreview");
}

function previewEditProductImages(index) {
  previewImageFiles(`productFile${index}`, `productPreview${index}`);
}

function previewImageFiles(fileInputId, previewId) {
  const files = document.getElementById(fileInputId).files;
  const preview = document.getElementById(previewId);
  preview.innerHTML = "";

  Array.from(files).slice(0, 8).forEach(file => {
    if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name)) return;

    const reader = new FileReader();
    reader.onload = event => {
      preview.insertAdjacentHTML("beforeend", `<img src="${event.target.result}" alt="ตัวอย่างรูปสินค้า">`);
    };
    reader.readAsDataURL(file);
  });
}

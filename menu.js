let cart = []; // Initialize an empty cart
let totalPrice = 0; // Initialize total price

// Add item to the cart
function addItemToCart(id, name, basePrice, quantity, addons, size) {
  // Create a unique ID based on the name, size, and addons
  const itemId = `${id}-${size}-${addons.join(",")}`;

  // Calculate the total price including addons
  const addonCost = addons.length * 10; // Ensure each addon costs ₱10
  const price = basePrice + addonCost;

  // Check if the item with the same unique id already exists in the cart
  const existingItemIndex = cart.findIndex(item => item.itemId === itemId);

  if (existingItemIndex !== -1) {
    // If item exists, update the quantity
    cart[existingItemIndex].quantity += quantity;
  } else {
    // Otherwise, add the new item to the cart with the correct size and addons
    cart.push({ itemId, id, name, price, quantity, addons, size });
  }

  // Update total price
  totalPrice += price * quantity;

  // Update cart UI
  updateCart();
  updateItemCounter(); // Update the item counter
}

// Remove item from the cart
function removeItemFromCart(itemId) {
  const itemIndex = cart.findIndex(item => item.itemId === itemId);
  if (itemIndex !== -1) {
    const item = cart[itemIndex];
    totalPrice -= item.price * item.quantity;
    cart.splice(itemIndex, 1);
    updateCart();
    updateItemCounter(); // Update the item counter after removal
  }
}


// Update the cart display and total price
function updateCart() {
  const cartItemsList = document.getElementById("cart-items");
  cartItemsList.innerHTML = ''; // Clear current cart

  cart.forEach(item => {
    const subtotal = item.price * item.quantity; // Calculate the subtotal for each item

    const li = document.createElement("li");
    li.classList.add("cart-item");
    li.innerHTML = `
      ${item.name} - ₱${item.price} x ${item.quantity} 
      <br> Size: ${item.size} | Add-ons: ${item.addons.length ? item.addons.join(", ") : "None"}
      <br> Subtotal: ₱${subtotal} <!-- Display subtotal for each item -->
      <button class="remove-btn" onclick="removeItemFromCart('${item.itemId}')">Remove</button>
    `;
    cartItemsList.appendChild(li);
  });

  // Update total price
  document.getElementById("total-price").textContent = `₱${totalPrice}`;

  // Show or hide the "Place Order" button based on cart contents
  document.getElementById("place-order").style.display = cart.length > 0 ? 'block' : 'none';
}

// Update the item counter on the cart button
function updateItemCounter() {
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0); // Sum all item quantities
  const counterElement = document.getElementById("cart-counter");

  if (itemCount > 0) {
    counterElement.style.display = 'inline-block'; // Show counter
    counterElement.textContent = itemCount; // Update counter value
  } else {
    counterElement.style.display = 'none'; // Hide counter if no items
  }
}

// Handle dropdown menu selection for sizes
document.querySelectorAll(".dropdown-menu .dropdown-item").forEach(item => {
  item.addEventListener("click", function() {
    const menu = item.closest(".dropdown");
    const button = menu.querySelector(".dropdown-toggle");
    button.textContent = this.textContent; // Update button text with selected size
    // Remove active class from all items and add to the clicked one
    menu.querySelectorAll('.dropdown-item').forEach(el => el.classList.remove('active'));
    item.classList.add('active'); // Mark the item as active
  });
});

// Add item to cart for Winter Melon
document.getElementById("add-to-cart-winterMelon").addEventListener("click", () => {
  const size = document.querySelector("#size-dropdown-winterMelon .active") ? 
    document.querySelector("#size-dropdown-winterMelon .active").textContent : "Milktea Series";
  const basePrice = size === "Small" ? 37 : 45;
  const quantity = parseInt(document.getElementById("quantity-winterMelon").value);
  const addons = [];
  if (document.getElementById("tapioca-winterMelon").checked) addons.push("Tapioca Pearls");
  if (document.getElementById("pudding-winterMelon").checked) addons.push("Pudding");
  const name = `Winter Melon Milktea (${size})`;
  addItemToCart("wintermelon", name, basePrice, quantity, addons, size);
});

// Add item to cart for Okinawa Milk Tea
document.getElementById("add-to-cart-okinawa").addEventListener("click", () => {
  const size = document.querySelector("#size-dropdown-okinawa .active") ? 
    document.querySelector("#size-dropdown-okinawa .active").textContent : "Milktea Series";
  const basePrice = size === "Small" ? 37 : 45;
  const quantity = parseInt(document.getElementById("quantity-okinawa").value);
  const addons = [];
  if (document.getElementById("tapioca-okinawa").checked) addons.push("Tapioca Pearls");
  if (document.getElementById("pudding-okinawa").checked) addons.push("Pudding");
  const name = `Okinawa Milk Tea (${size})`;
  addItemToCart("okinawa", name, basePrice, quantity, addons, size);
});

// Add item to cart for Dark Choco
document.getElementById("add-to-cart-darkChoco").addEventListener("click", () => {
  const size = document.querySelector("#size-dropdown-darkChoco .active") ? 
    document.querySelector("#size-dropdown-darkChoco .active").textContent : "Milktea Series";
  const basePrice = size === "Small" ? 45 : 55;
  const quantity = parseInt(document.getElementById("quantity-darkChoco").value);
  const addons = [];
  if (document.getElementById("tapioca-darkChoco").checked) addons.push("Tapioca Pearls");
  if (document.getElementById("pudding-darkChoco").checked) addons.push("Pudding");
  const name = `Dark Choco Milktea (${size})`;
  addItemToCart("darkchoco", name, basePrice, quantity, addons, size);
});

// Add item to cart for Matcha Milk Tea
document.getElementById("add-to-cart-matcha").addEventListener("click", () => {
  const size = document.querySelector("#size-dropdown-matcha .active") ? 
    document.querySelector("#size-dropdown-matcha .active").textContent : "Milktea Series";
  const basePrice = size === "Small" ? 45 : 55;
  const quantity = parseInt(document.getElementById("quantity-matcha").value);
  const addons = [];
  if (document.getElementById("tapioca-matcha").checked) addons.push("Tapioca Pearls");
  if (document.getElementById("pudding-matcha").checked) addons.push("Pudding");
  const name = `Matcha Milktea (${size})`;
  addItemToCart("matcha", name, basePrice, quantity, addons, size);
});

document.getElementById("add-to-cart-saltedcaramel").addEventListener("click", () => {
  const size = document.querySelector("#size-dropdown-saltedcaramel .active") ? 
    document.querySelector("#size-dropdown-saltedcaramel .active").textContent : "Milktea Series";
  const basePrice = size === "Small" ? 37 : 45;
  const quantity = parseInt(document.getElementById("quantity-saltedcaramel").value);
  const addons = [];
  if (document.getElementById("tapioca-saltedcaramel").checked) addons.push("Tapioca Pearls");
  if (document.getElementById("pudding-saltedcaramel").checked) addons.push("Pudding");
  const name = `Salted Caramel Milk Tea (${size})`;
  addItemToCart("saltedcaramel", name, basePrice, quantity, addons, size);
});


// Initial UI setup
document.addEventListener("DOMContentLoaded", () => {
  updateCart(); // Update the cart when the page is loaded
  updateItemCounter(); // Update the item counter on page load
});

// Function to toggle the cart visibility
function toggleCart() {
  const cartContainer = document.getElementById("cart");
  const currentDisplay = cartContainer.style.display;
  // Toggle the display property between 'block' and 'none'
  cartContainer.style.display = currentDisplay === 'block' ? 'none' : 'block';
}

// Show the confirmation modal when the Place Order button is clicked
function showConfirmationModal() {
  // Show the confirmation modal
  document.getElementById("confirmation-modal").style.display = "block";
  document.getElementById("confirmation-message").style.display = "none"; // Hide any previous confirmation messages
}

// Handle confirmation (Yes)
document.getElementById("confirm-yes").addEventListener("click", () => {
  // Confirm the order and reset the cart
  alert("Your order has been placed successfully! Thank you for ordering.");

  // Reset cart
  cart = [];
  totalPrice = 0;

  // Update the cart UI
  updateCart();
  updateItemCounter(); // Reset counter

  // Hide the confirmation modal
  document.getElementById("confirmation-modal").style.display = "none";
  document.getElementById("confirmation-message").style.display = "block"; // Show confirmation message
});

// Handle cancellation (No)
document.getElementById("confirm-no").addEventListener("click", () => {
  // Hide the confirmation modal without making any changes
  document.getElementById("confirmation-modal").style.display = "none";
});

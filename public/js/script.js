// यह फ़ंक्शन सर्वर से प्रोडक्ट्स का डेटा प्राप्त करता है
async function fetchProducts() {
    try {
        // हम उस API endpoint को कॉल कर रहे हैं जो हमने server.js में बनाया था
        const response = await fetch('/api/products');
        
        // प्रतिक्रिया (response) को JSON फॉर्मेट में बदलें
        const products = await response.json();
        
        // डेटा मिलने के बाद, उसे वेबसाइट पर दिखाएं
        displayProducts(products);
        
    } catch (error) {
        // अगर कोई गलती हो (जैसे सर्वर डाउन हो), तो यूज़र को बताएं
        console.error("Error fetching products:", error);
        const listingDiv = document.getElementById('product-listing');
        listingDiv.innerHTML = '<p style="color: red;">क्षमा करें, प्रोडक्ट्स लोड नहीं हो सके।</p>';
    }
}

// यह फ़ंक्शन प्राप्त डेटा को HTML में बदलता है और दिखाता है
function displayProducts(products) {
    const listingDiv = document.getElementById('product-listing');
    listingDiv.innerHTML = ''; // 'लोडिंग प्रोडक्ट्स...' को हटा दें

    if (products.length === 0) {
        listingDiv.innerHTML = '<p>अभी कोई प्रोडक्ट उपलब्ध नहीं है।</p>';
        return;
    }

    // हर एक प्रोडक्ट के लिए लूप चलाएं
    products.forEach(product => {
        // 1. एक नया प्रोडक्ट कार्ड एलिमेंट बनाएं
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        
        // 2. कार्ड के अंदर का HTML कंटेंट सेट करें
        // ध्यान दें: हमने अभी इमेज के लिए सिर्फ टेक्स्ट रखा है
        productCard.innerHTML = `
            <img src="/images/${product.image}" alt="${product.name}" style="width: 100%; height: 200px; object-fit: cover;">
            <h3>${product.name}</h3>
            <p><strong>₹${product.price}</strong></p>
            <p>${product.description.substring(0, 50)}...</p>
            <button onclick="alert('Product ID: ${product.id} added to cart!')">कार्ट में जोड़ें</button>
        `;
        
        // 3. कार्ड को मुख्य लिस्टिंग सेक्शन में जोड़ें
        listingDiv.appendChild(productCard);
    });
}

// पेज लोड होते ही प्रोडक्ट्स को fetch करना शुरू करें
fetchProducts();
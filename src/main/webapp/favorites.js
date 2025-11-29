document.addEventListener('DOMContentLoaded', function() {
    checkLogin();
    loadFavorites();
    document.getElementById('logoutLink').addEventListener('click', logout);
});

function checkLogin() {
    const loggedIn = localStorage.getItem('logged-in') === 'true';
    if (!loggedIn) {
        alert('Please login first');
        window.location.href = 'login.html';
    }
}

function logout() {
    localStorage.clear();
    //alert('Logged out successfully');
    window.location.href = 'index.html';
}

async function loadFavorites() {
    const username = localStorage.getItem('user-username');
    
    try {
        const response = await fetch(`/yygupta_CSCI201_Assignment3/favorites?username=${encodeURIComponent(username)}`);
        const favorites = await response.json();
        
        displayFavorites(favorites);
    } catch (error) {
        console.error('Error loading favorites:', error);
        alert('Failed to load favorites');
    }
}

async function displayFavorites(favorites) {
    const container = document.getElementById('favoritesContainer');
    const emptyMessage = document.getElementById('emptyMessage');
    
    if (!favorites || favorites.length === 0) {
        container.style.display = 'none';
        emptyMessage.style.display = 'block';
        alert('You have no favorites!');
        return;
    }
    
    container.style.display = 'block';
    emptyMessage.style.display = 'none';
    container.innerHTML = '';
    
    for (const favorite of favorites) {
        // Fetch price range and time for each event
        let priceRange = 'N/A';
        let eventTime = '';
        try {
            const url = `https://us-central1-quixotic-dynamo-165616.cloudfunctions.net/getEvents/eventDetail/${favorite.eventId}`;
            const response = await fetch(url);
            const details = await response.json();
            
            if (details.price.min !== -1 && details.price.max !== -1) {
                priceRange = `${details.price.min} - ${details.price.max}`;
            }
            
            // Get the time if available
            if (details.date && details.date.localTime) {
                eventTime = ' ' + details.date.localTime;
            }
        } catch (error) {
            console.error('Error fetching details for event:', favorite.eventId);
        }
        
        const item = document.createElement('div');
        item.className = 'favorite-item';
        item.innerHTML = `
            <div class="favorite-name">${favorite.eventName}</div>
            <button class="remove-btn" data-event-id="${favorite.eventId}">x</button>
            <div class="favorite-date">${favorite.eventDate}${eventTime}</div>
            <div class="favorite-price">${priceRange}</div>
        `;
        
        // Click item to view details (except when clicking X button)
        item.addEventListener('click', (e) => {
            if (!e.target.classList.contains('remove-btn')) {
                viewEventDetails(favorite.eventId);
            }
        });
        
        // Remove button
        item.querySelector('.remove-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            removeFavorite(favorite.eventId);
        });
        
        container.appendChild(item);
    }
}

async function removeFavorite(eventId) {
    const username = localStorage.getItem('user-username');
    
    try {
        const payload = {
            username: username,
            eventId: eventId,
            action: 'remove'
        };
        
        const response = await fetch('/yygupta_CSCI201_Assignment3/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (response.ok) {
            alert('Removed from Favorites');
            // Close details if this event is currently shown
            document.getElementById('eventDetailsSection').style.display = 'none';
            loadFavorites(); // Reload the list
        }
    } catch (error) {
        console.error('Error removing favorite:', error);
        alert('Failed to remove favorite');
    }
}

// Show event details on favorites page
async function viewEventDetails(eventId) {
    try {
        const url = `https://us-central1-quixotic-dynamo-165616.cloudfunctions.net/getEvents/eventDetail/${eventId}`;
        const response = await fetch(url);
        const details = await response.json();
        
        displayEventDetailsOnPage(eventId, details);
    } catch (error) {
        console.error('Error fetching event details:', error);
        alert('Failed to load event details');
    }
}

function displayEventDetailsOnPage(eventId, details) {
    const minPrice = details.price.min === -1 ? 'N/A' : details.price.min;
    const maxPrice = details.price.max === -1 ? 'N/A' : details.price.max;
    const priceRange = `${minPrice} - ${maxPrice}`;
    const pricesAvailable = details.price.min !== -1 && details.price.max !== -1;
    
    const detailsContent = document.getElementById('eventDetailsContent');
    detailsContent.innerHTML = `
        <div class="event-details-card">
            <button class="details-close-btn" onclick="closeEventDetails()">&times;</button>
            <h2>${details.event.name}</h2>
            
            <div class="details-grid">
                <div class="details-left">
                    <div class="detail-item">
                        <h3>Date</h3>
                        <p>${details.date.localDate} ${details.date.localTime}</p>
                    </div>
                    
                    <div class="detail-item">
                        <h3>Venue</h3>
                        <p>${details.event.venue}</p>
                    </div>
                    
                    <div class="detail-item">
                        <h3>Price Range</h3>
                        <p>${priceRange}</p>
                    </div>
                    
                    <div class="detail-item">
                        <h3>More Info</h3>
                        <p><a href="${details.event.url}" target="_blank">Ticketmaster</a></p>
                    </div>
                </div>
                
                <div class="details-right">
                    <h3>Quantity of Tickets to Purchase</h3>
                    <input type="number" id="purchaseQuantity" min="1" placeholder="Enter quantity" ${!pricesAvailable ? 'disabled' : ''}>
                    <button class="btn-purchase" id="purchaseBtn" ${!pricesAvailable ? 'disabled' : ''} 
                            data-event-id="${eventId}" 
                            data-event-name="${details.event.name}" 
                            data-min-price="${details.price.min}">
                        PURCHASE
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('eventDetailsSection').style.display = 'block';
    
    // Add purchase button handler if prices available
    if (pricesAvailable) {
        document.getElementById('purchaseBtn').addEventListener('click', handlePurchase);
    }
}

function closeEventDetails() {
    document.getElementById('eventDetailsSection').style.display = 'none';
}

async function handlePurchase(event) {
    const button = event.target;
    const eventId = button.dataset.eventId;
    const eventName = button.dataset.eventName;
    const minPrice = parseFloat(button.dataset.minPrice);
    const quantity = parseInt(document.getElementById('purchaseQuantity').value);
    const username = localStorage.getItem('user-username');
    
    if (!quantity || quantity < 1) {
        alert('FAILED: Purchase not possible');
        return;
    }
    
    const totalCost = minPrice * quantity;
    
    try {
        const payload = {
            username: username,
            eventId: eventId,
            eventName: eventName,
            action: 'buy',
            quantity: quantity,
            price: minPrice
        };
        
        const response = await fetch('/yygupta_CSCI201_Assignment3/trade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(`SUCCESS: Executed purchase of ${quantity} tickets of ${eventName} for $${totalCost.toFixed(2)}`);
            document.getElementById('purchaseQuantity').value = '';
        } else {
            alert('FAILED: Purchase not possible');
        }
    } catch (error) {
        console.error('Error purchasing tickets:', error);
        alert('FAILED: Purchase not possible');
    }
}

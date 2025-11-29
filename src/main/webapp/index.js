document.addEventListener('DOMContentLoaded', function() {
    updateNavbar();
    document.getElementById('searchBtn').addEventListener('click', searchEvents);
    document.getElementById('logoutLink').addEventListener('click', logout);

    // Show details if redirected from favorites
    const viewEventId = localStorage.getItem('view-event-id');
    if (viewEventId) {
        localStorage.removeItem('view-event-id');
        showEventDetails(viewEventId);
    }
});

function updateNavbar() {
    const loggedIn = localStorage.getItem('logged-in') === 'true';
    const username = localStorage.getItem('user-username');
    document.getElementById('loginLink').style.display = loggedIn && username ? 'none' : 'inline';
    document.getElementById('favoritesLink').style.display = loggedIn && username ? 'inline' : 'none';
    document.getElementById('walletLink').style.display = loggedIn && username ? 'inline' : 'none';
    document.getElementById('logoutLink').style.display = loggedIn && username ? 'inline' : 'none';
}

function logout() {
    localStorage.clear();
    //alert('Logged out successfully');
    window.location.href = 'index.html';
}

async function searchEvents() {
    const keyword = document.getElementById('keyword').value.trim();
    const location = document.getElementById('location').value.trim();
    if (!keyword || !location) {
        alert('Please enter both keyword and location');
        return;
    }
    const url = `https://us-central1-quixotic-dynamo-165616.cloudfunctions.net/getEvents/search?keyword=${encodeURIComponent(keyword)}&city=${encodeURIComponent(location)}`;
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Network or server error');
        const events = await response.json();
        if (!Array.isArray(events) || events.length === 0) {
            displayResults([]);
            return;
        }
        displayResults(events);
    } catch (error) {
        console.error('Error searching events:', error);
        alert('Failed to search events. Please try again.');
        displayResults([]);
    }
}

function displayResults(events) {
    const resultsBody = document.getElementById('resultsBody');
    resultsBody.innerHTML = '';
    if (!events || events.length === 0) {
        document.getElementById('resultsSection').style.display = 'block';
        resultsBody.innerHTML = '<tr><td colspan="4">No events found</td></tr>';
        return;
    }
    const loggedIn = localStorage.getItem('logged-in') === 'true';
    events.forEach(event => {
        // Defensive: property checks
        const eventId = event.eventId || event.id || '';
        const date = event.localDate || event.date || '';
        const images = event.images || event.icon || '';
        const name = event.name || '';
        const venue = event.venue || '';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${date}</td>
            <td><img src="${images}" alt="Event" class="event-icon"></td>
            <td style="white-space:normal;">${name}</td>
            <td>${venue}</td>
        `;
        // Only clickable if logged in and eventId exists
        if (loggedIn && eventId) {
            row.addEventListener('click', () => showEventDetails(eventId));
        }
        resultsBody.appendChild(row);
    });
    document.getElementById('resultsSection').style.display = 'block';
    document.getElementById('detailsSection').style.display = 'none';
}

async function showEventDetails(eventId) {
    try {
        const url = `https://us-central1-quixotic-dynamo-165616.cloudfunctions.net/getEvents/eventDetail/${eventId}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to get event details');
        const details = await response.json();
        await displayEventDetails(eventId, details);
    } catch (error) {
        console.error('Error fetching event details:', error);
        alert('Failed to load event details');
    }
}

async function displayEventDetails(eventId, details) {
    const username = localStorage.getItem('user-username');
    const isFavorite = username ? await checkIfFavorite(eventId, username) : false;
    const minPrice = details.price.min !== undefined && details.price.min !== -1 ? details.price.min : 'N/A';
    const maxPrice = details.price.max !== undefined && details.price.max !== -1 ? details.price.max : 'N/A';
    const pricesAvailable = details.price.min !== -1 && details.price.max !== -1;
    const ticketUrl = details.event.url || '';

    document.getElementById('detailsSection').style.display = 'flex';
    const detailsContent = document.getElementById('detailsContent');
    detailsContent.innerHTML = `
        <div class="event-details-card">
            <div class="event-details-heading">
                <h2 style="display:inline-flex;align-items:center;gap:1rem;">
                    ${details.event.name}
                    <span class="star-area">
                        <i class="fa-star ${isFavorite ? 'fas favorited' : 'far'} star-icon" id="starIcon" data-event-id="${eventId}"></i>
                    </span>
                </h2>
            </div>
            <div class="details-content-layout">
                <div class="details-left">
                    <div>
                        <div class="detail-label">Date</div>
                        <div class="detail-value">${details.date.localDate} ${details.date.localTime || ''}</div>
                    </div>
                    <div>
                        <div class="detail-label">Venue</div>
                        <div class="detail-value">${details.event.venue}</div>
                    </div>
                    <div>
                        <div class="detail-label">Price Range</div>
                        <div class="detail-value">${minPrice} - ${maxPrice}</div>
                    </div>
                    <div class="ticket-link">
                        <div class="detail-label">More Info</div>
                        <div class="detail-value"><a href="${ticketUrl}" target="_blank">Ticketmaster</a></div>
                    </div>
                </div>
                <div class="details-right">
                    <div class="qty-label">Quantity of Tickets to Purchase</div>
                    <div class="purchase-box">
                        <input type="number" id="quantity" class="purchase-qty-input" min="1" placeholder="Enter quantity" ${!pricesAvailable ? 'disabled' : ''}>
                        <button class="purchase-btn" id="purchaseBtn" ${!pricesAvailable ? 'disabled' : ''}>PURCHASE</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    detailsContent.dataset.eventName = details.event.name;
    detailsContent.dataset.minPrice = details.price.min || 0;
    detailsContent.dataset.eventId = eventId;

    // Re-attach star click event EVERY render!
    const starIcon = document.getElementById('starIcon');
    if (starIcon) {
        starIcon.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleFavorite(e);
        });
    }
    if (pricesAvailable) {
        document.getElementById('purchaseBtn').addEventListener('click', purchaseTickets);
    }
}

// Toggle star visually AND update backend
async function toggleFavorite(e) {
    const icon = e.target;
    const username = localStorage.getItem('user-username');
    const eventId = icon.dataset.eventId;
    const detailsContent = document.getElementById('detailsContent');
    const eventName = detailsContent.dataset.eventName;
    const isFavorited = icon.classList.contains('favorited');

    // Toggle UI first for responsiveness
    icon.classList.toggle('fas');
    icon.classList.toggle('far');
    icon.classList.toggle('favorited');

    // Get event details from the current details display
    try {
        // Fetch full event details to get date, venue, etc.
        const url = `https://us-central1-quixotic-dynamo-165616.cloudfunctions.net/getEvents/eventDetail/${eventId}`;
        const response = await fetch(url);
        const details = await response.json();

        const payload = {
            username: username,
            eventId: eventId,
            eventName: eventName,
            eventDate: details.date.localDate,          // ADD THIS
            venue: details.event.venue,                  // ADD THIS
            imageUrl: details.event.images || '',       // ADD THIS (if your servlet expects it)
            action: isFavorited ? 'remove' : 'add'
        };

        const favResponse = await fetch('/yygupta_CSCI201_Assignment3/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await favResponse.json();
        
        if (result.success) {
            if (isFavorited) {
                alert('Removed from Favorites');
            } else {
                alert(`Added ${eventName} to favorites`);
            }
        } else {
            alert('Failed to update favorites');
        }
    } catch (error) {
        console.error('Error toggling favorite:', error);
        alert('Failed to update favorites');
        // Revert the icon if backend failed
        icon.classList.toggle('fas');
        icon.classList.toggle('far');
        icon.classList.toggle('favorited');
    }
}



async function checkIfFavorite(eventId, username) {
    try {
        const response = await fetch(`/yygupta_CSCI201_Assignment3/favorites?username=${encodeURIComponent(username)}`);
        if (!response.ok) return false;
        const favorites = await response.json();
        return Array.isArray(favorites) && favorites.some(fav => fav.eventId === eventId);
    } catch (error) {
        console.error('Error checking favorites:', error);
        return false;
    }
}



async function purchaseTickets() {
    const username = localStorage.getItem('user-username');
    const quantity = parseInt(document.getElementById('quantity').value);
    const detailsContent = document.getElementById('detailsContent');
    const eventName = detailsContent.dataset.eventName;
    const minPrice = parseFloat(detailsContent.dataset.minPrice);
    const eventId = detailsContent.dataset.eventId;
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
            document.getElementById('quantity').value = '';
        } else {
            alert('FAILED: Purchase not possible');
        }
    } catch (error) {
        console.error('Error purchasing tickets:', error);
        alert('FAILED: Purchase not possible');
    }
}
